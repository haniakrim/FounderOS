import { describe, it, expect, beforeEach } from "vitest";
import { resetDbForTests, getDb } from "../lib/db";
import { upsertOperatorByEmail } from "../lib/auth";
import {
  putChallenge,
  takeChallenge,
  upsertPasskeyIdentity,
  listPasskeys,
  getPasskeyByCredentialId,
  updatePasskeyCounter,
  removePasskeyIdentity,
  credentialDeleteRules,
  base64urlToBytes,
  bytesToBase64url,
  resetPasskeyForTests,
  type PasskeyCredential,
} from "../lib/passkey";

let opSeq = 0;
function ensureOperator(passwordHash: string | null = null): string {
  opSeq += 1;
  const op = upsertOperatorByEmail(
    `op${opSeq}@pkey.test`,
    passwordHash ? "realpassword1" : undefined,
  );
  if (passwordHash === null) {
    getDb()
      .prepare(`update operators set password_hash = null where id = ?`)
      .run(op.id);
  }
  return op.id;
}

function fixture(
  overrides: Partial<PasskeyCredential> = {},
): PasskeyCredential {
  return {
    credentialId: "cred_A",
    publicKey: bytesToBase64url(new Uint8Array([1, 2, 3])),
    counter: 0,
    deviceType: "multiDevice",
    backedUp: true,
    createdAt: Math.floor(Date.now() / 1000),
    label: "Test passkey",
    ...overrides,
  };
}

describe("passkey store", () => {
  beforeEach(() => {
    resetDbForTests(":memory:");
    resetPasskeyForTests();
  });

  it("stores and lists a passkey with its label, backup state, and register time", () => {
    const opA = ensureOperator();
    const registeredAt = 1_700_000_000_000;
    upsertPasskeyIdentity(
      opA,
      fixture({ createdAt: registeredAt, label: "Laptop" }),
    );
    const items = listPasskeys(opA);
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe("cred_A");
    expect(items[0].label).toBe("Laptop");
    expect(items[0].backedUp).toBe(true);
    // regression: createdAt comes from the credential JSON, never a db column
    expect(items[0].createdAt).toBe(registeredAt);
  });

  it("round-trips the credential through getPasskeyByCredentialId", () => {
    const opB = ensureOperator(null);
    upsertPasskeyIdentity(opB, fixture({ credentialId: "cred_B" }));
    const found = getPasskeyByCredentialId("cred_B");
    expect(found?.operatorId).toBe(opB);
    expect(found?.credential.publicKey).not.toBe("");
  });

  it("updates the counter and keeps other fields", () => {
    const opC = ensureOperator(null);
    upsertPasskeyIdentity(opC, fixture({ credentialId: "cred_C" }));
    updatePasskeyCounter("cred_C", 7);
    const found = getPasskeyByCredentialId("cred_C");
    expect(found?.credential.counter).toBe(7);
    expect(found?.credential.label).toBe("Test passkey");
  });

  it("removes only the owner's own credential", () => {
    const opD = ensureOperator(null);
    upsertPasskeyIdentity(opD, fixture({ credentialId: "cred_D1" }));
    const opE = ensureOperator(null);
    upsertPasskeyIdentity(opE, fixture({ credentialId: "cred_D2" }));
    expect(removePasskeyIdentity(opD, "cred_D2")).toBe(false);
    expect(removePasskeyIdentity(opD, "cred_D1")).toBe(true);
    expect(listPasskeys(opD)).toHaveLength(0);
  });

  it("delete rules allow a delete only when another way in survives", () => {
    const opF = ensureOperator("realpassword1");
    upsertPasskeyIdentity(opF, fixture({ credentialId: "cred_E" }));
    getDb()
      .prepare(`update operators set password_hash = null where id = ?`)
      .run(opF);
    expect(credentialDeleteRules(opF, "cred_E")).toEqual({
      hasOtherPasskey: false,
      hasPassword: false,
    });
    getDb()
      .prepare(`update operators set password_hash = 'x' where id = ?`)
      .run(opF);
    expect(credentialDeleteRules(opF, "cred_E").hasPassword).toBe(true);
  });
});

describe("passkey challenge store", () => {
  beforeEach(() => {
    resetPasskeyForTests();
  });

  it("is single-use", () => {
    putChallenge("login:x@y.z", "chal-1");
    expect(takeChallenge("login:x@y.z")).toBe("chal-1");
    expect(takeChallenge("login:x@y.z")).toBeNull();
  });
});
