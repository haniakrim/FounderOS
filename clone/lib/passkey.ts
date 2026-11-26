import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type RegistrationResponseJSON,
  type AuthenticationResponseJSON,
  type VerifiedRegistrationResponse,
  type VerifiedAuthenticationResponse,
} from "@simplewebauthn/server";
import crypto from "node:crypto";
import { getDb } from "./db";

export interface PasskeyCredential {
  credentialId: string; // base64url
  publicKey: string; // base64url of the credential public key
  counter: number;
  transports?: string[];
  deviceType: "singleDevice" | "multiDevice";
  backedUp: boolean;
  createdAt: number;
  label: string;
}

export interface PasskeySummary {
  id: string; // credentialId
  label: string;
  createdAt: number;
  backedUp: boolean;
}

// Challenges are short-lived (5 min) and single-use. The app is one Node
// process over SQLite, so an in-process store is consistent; a restart only
// forces the ceremony to restart.
const challenges = new Map<string, { challenge: string; expiresAt: number }>();

export function resetPasskeyForTests(): void {
  challenges.clear();
}

export function putChallenge(key: string, challenge: string): void {
  challenges.set(key, { challenge, expiresAt: Date.now() + 5 * 60 * 1000 });
}

export function takeChallenge(key: string): string | null {
  const entry = challenges.get(key);
  if (!entry) return null;
  challenges.delete(key);
  if (entry.expiresAt < Date.now()) return null;
  return entry.challenge;
}

export function passkeyRpId(): string {
  return process.env.PASSKEY_RP_ID?.trim() || "localhost";
}

export function passkeyRpName(): string {
  return process.env.PASSKEY_RP_NAME?.trim() || "Match & Co.";
}

// Origins the ceremonies accept. PASSKEY_ORIGINS (comma-separated) pins
// production; otherwise the caller passes the request's own origin.
export function passkeyOrigins(reqOrigin: string): string[] {
  const configured = process.env.PASSKEY_ORIGINS?.trim();
  if (configured) {
    const list = configured
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (list.length > 0) return list;
  }
  return [reqOrigin];
}

export function listPasskeys(operatorId: string): PasskeySummary[] {
  const db = getDb();
  const rows = db
    .prepare(
      `select external_uid as externalUid, credential
         from operator_identities
        where operator_id = ? and provider = 'passkey'
        order by external_uid asc`,
    )
    .all(operatorId) as Array<{
    externalUid: string;
    credential: string | null;
  }>;
  return rows.map((row) => {
    let label = "Passkey";
    let backedUp = false;
    let createdAt = 0;
    try {
      const info = JSON.parse(
        row.credential ?? "{}",
      ) as Partial<PasskeyCredential>;
      if (typeof info.label === "string" && info.label) label = info.label;
      if (typeof info.backedUp === "boolean") backedUp = info.backedUp;
      // operator_identities has no created_at column; the credential JSON is
      // the only stored record of when the passkey was registered.
      if (typeof info.createdAt === "number") createdAt = info.createdAt;
    } catch {
      // unparsable credential JSON lists with defaults
    }
    return { id: row.externalUid, label, createdAt, backedUp };
  });
}

export function upsertPasskeyIdentity(
  operatorId: string,
  credential: PasskeyCredential,
): void {
  const db = getDb();
  db.prepare(
    `insert into operator_identities (id, operator_id, provider, external_uid, credential)
     values (?, ?, 'passkey', ?, ?)
     on conflict do nothing`,
  ).run(
    `opid_${crypto.randomUUID()}`,
    operatorId,
    credential.credentialId,
    JSON.stringify(credential),
  );
}

export function getPasskeyByCredentialId(
  credentialId: string,
): { operatorId: string; credential: PasskeyCredential } | null {
  const db = getDb();
  const row = db
    .prepare(
      `select operator_id as operatorId, credential
         from operator_identities
        where provider = 'passkey' and external_uid = ?`,
    )
    .get(credentialId) as
    { operatorId: string; credential: string } | undefined;
  if (!row) return null;
  try {
    const info = JSON.parse(row.credential) as PasskeyCredential;
    return { operatorId: row.operatorId, credential: info };
  } catch {
    return null;
  }
}

export function updatePasskeyCounter(
  credentialId: string,
  counter: number,
): void {
  const existing = getPasskeyByCredentialId(credentialId);
  if (!existing) return;
  const updated: PasskeyCredential = { ...existing.credential, counter };
  getDb()
    .prepare(
      `update operator_identities set credential = ?
        where provider = 'passkey' and external_uid = ?`,
    )
    .run(JSON.stringify(updated), credentialId);
}

export function removePasskeyIdentity(
  operatorId: string,
  credentialId: string,
): boolean {
  const res = getDb()
    .prepare(
      `delete from operator_identities
        where operator_id = ? and provider = 'passkey' and external_uid = ?`,
    )
    .run(operatorId, credentialId);
  return res.changes > 0;
}

export function credentialDeleteRules(
  operatorId: string,
  credentialId: string,
): {
  hasOtherPasskey: boolean;
  hasPassword: boolean;
} {
  const db = getDb();
  const passkeyCount = db
    .prepare(
      `select count(*) as n from operator_identities
        where operator_id = ? and provider = 'passkey' and external_uid != ?`,
    )
    .get(operatorId, credentialId) as { n: number };
  const op = db
    .prepare(`select password_hash as passwordHash from operators where id = ?`)
    .get(operatorId) as { passwordHash: string | null };
  return {
    hasOtherPasskey: passkeyCount.n > 0,
    hasPassword: !!op?.passwordHash,
  };
}

export function toWebAuthnCredential(info: PasskeyCredential): {
  id: string;
  publicKey: Uint8Array<ArrayBuffer>;
  counter: number;
  transports?: string[];
} {
  return {
    id: info.credentialId,
    publicKey: base64urlToBytes(info.publicKey),
    counter: info.counter,
    transports: info.transports,
  };
}

export function base64urlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const b64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  const buf = Buffer.from(padded, "base64");
  const arr = new Uint8Array(buf.byteLength);
  arr.set(buf);
  return arr;
}

export function bytesToBase64url(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64url");
}

// Registration ceremony -------------------------------------------------------
export async function createRegistrationOptionsFor(
  operatorId: string,
  email: string,
  displayName: string | null,
): Promise<ReturnType<typeof generateRegistrationOptions>> {
  const exclude = listPasskeys(operatorId).map((p) => ({ id: p.id }));
  return generateRegistrationOptions({
    rpName: passkeyRpName(),
    rpID: passkeyRpId(),
    userName: email,
    userDisplayName: displayName || email,
    attestationType: "none",
    excludeCredentials: exclude,
  });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
type VerifiedReg = VerifiedRegistrationResponse;

export async function verifyRegistrationFor(
  response: RegistrationResponseJSON,
  expectedChallenge: string,
  reqOrigin: string,
): Promise<VerifiedRegistrationResponse> {
  return verifyRegistrationResponse({
    response,
    expectedChallenge,
    expectedOrigin: passkeyOrigins(reqOrigin),
    expectedRPID: passkeyRpId(),
    requireUserVerification: false,
  });
}

// Authentication ceremony -----------------------------------------------------
export async function createLoginOptionsFor(
  operatorId: string,
): Promise<ReturnType<typeof generateAuthenticationOptions>> {
  const allow = listPasskeys(operatorId).map((p) => ({ id: p.id }));
  return generateAuthenticationOptions({
    rpID: passkeyRpId(),
    allowCredentials: allow,
  });
}

export async function verifyLoginFor(
  response: AuthenticationResponseJSON,
  expectedChallenge: string,
  credential: PasskeyCredential,
  reqOrigin: string,
): Promise<VerifiedAuthenticationResponse> {
  return verifyAuthenticationResponse({
    response,
    expectedChallenge,
    expectedOrigin: passkeyOrigins(reqOrigin),
    expectedRPID: passkeyRpId(),
    credential: toWebAuthnCredential(credential),
  });
}
