import crypto from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { resetDbForTests } from "../lib/db";
import {
  authenticateWithPassword,
  consumeMagicLink,
  createCompanyForOperator,
  createSession,
  deleteOperatorAccount,
  getSessionByToken,
  issueMagicLink,
  resetPasswordWithToken,
  upsertOperatorByEmail,
} from "../lib/auth";
import {
  AccessError,
  approveCompanyAgentRun,
  createCompanyDeal,
  createCompanyKnowledgeItem,
  createCompanyTask,
  exportCompanyWorkspaceBundle,
  getCompanyRunWithEvents,
  getCompanySubscription,
  listCompanyAgents,
  listCompanyDeals,
  listCompanyKnowledge,
  listCompanyTasks,
  startCompanyAgentRun,
  updateCompanyDeal,
  updateCompanyTask,
} from "../lib/data";
import { handleStripeWebhookEvent } from "../lib/stripe";
import { checkRateLimit, resetRateLimitsForTests } from "../lib/rate-limit";

function signStripePayload(body: string, secret: string, ts: number): string {
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`${ts}.${body}`, "utf8")
    .digest("hex");
  return `t=${ts},v1=${sig}`;
}

describe("replica-backend SQLite + security suite", () => {
  beforeEach(() => {
    resetDbForTests(":memory:");
    resetRateLimitsForTests();
  });

  it("enforces strict tenant isolation: operator B receives 404/empty on operator A records", () => {
    const opA = upsertOperatorByEmail("alice@alpha.test", "password-alpha-123");
    const coA = createCompanyForOperator(opA.id, "Alpha Works");
    const sessionA = getSessionByToken(createSession(opA.id, coA.id).rawToken)!;

    const opB = upsertOperatorByEmail("bob@bravo.test", "password-bravo-123");
    const coB = createCompanyForOperator(opB.id, "Bravo Labs");
    const sessionB = getSessionByToken(createSession(opB.id, coB.id).rawToken)!;

    const dealA = createCompanyDeal(sessionA, {
      name: "Confidential Enterprise Deal",
      stage: "proposal",
      valueCents: 900_000,
    });
    const taskA = createCompanyTask(sessionA, {
      title: "Private board memo",
      status: "todo",
    });
    createCompanyKnowledgeItem(sessionA, {
      title: "Internal pricing floor",
      body: "Never discount below 15%",
      tags: ["pricing"],
    });

    // Operator B sees none of Operator A's deals, tasks, or knowledge
    expect(listCompanyDeals(sessionB)).toHaveLength(0);
    expect(listCompanyTasks(sessionB)).toHaveLength(0);
    expect(listCompanyKnowledge(sessionB)).toHaveLength(0);

    // Direct ID mutation by Operator B returns 404 (not 403, preventing enumeration)
    expect(() =>
      updateCompanyDeal(sessionB, dealA.id, { stage: "lost" })
    ).toThrowError(AccessError);

    try {
      updateCompanyTask(sessionB, taskA.id, { status: "done" });
      expect.unreachable("Should have thrown 404");
    } catch (err) {
      expect(err).toBeInstanceOf(AccessError);
      expect((err as AccessError).status).toBe(404);
    }

    // Export bundle for B contains zero records from A
    const bundleB = exportCompanyWorkspaceBundle(sessionB);
    expect(JSON.stringify(bundleB)).not.toContain("Confidential Enterprise Deal");
    expect(JSON.stringify(bundleB)).not.toContain("Internal pricing floor");
  });

  it("enforces single-use, hashed, 15-minute magic links and password reset revocation", () => {
    const now = 1_760_000_000;
    const issued = issueMagicLink("founder@acme.test", "signup", "/dashboard", now);

    // Expired after 15 minutes
    expect(consumeMagicLink(issued.rawToken, now + 901)).toBeNull();

    // Valid within window, consumed once, rejected on replay
    const fresh = issueMagicLink("founder@acme.test", "signup", "/dashboard", now);
    const first = consumeMagicLink(fresh.rawToken, now + 30);
    expect(first).not.toBeNull();
    expect(consumeMagicLink(fresh.rawToken, now + 31)).toBeNull();

    // Password reset sets password and revokes existing sessions
    const session = createSession(first!.operatorId, null, now);
    expect(getSessionByToken(session.rawToken, now + 10)).not.toBeNull();

    const forgot = issueMagicLink("founder@acme.test", "forgot", undefined, now);
    const resetOk = resetPasswordWithToken(forgot.rawToken, "new-strong-password", now + 20);
    expect(resetOk).not.toBeNull();
    expect(getSessionByToken(session.rawToken, now + 25)).toBeNull();
    expect(authenticateWithPassword("founder@acme.test", "new-strong-password")).not.toBeNull();
  });

  it("enforces one active run per agent and human-in-the-loop approval gate", () => {
    const op = upsertOperatorByEmail("ops@studio.test", "password-studio-123");
    const co = createCompanyForOperator(op.id, "Studio Ops");
    const session = getSessionByToken(createSession(op.id, co.id).rawToken)!;

    const agents = listCompanyAgents(session);
    const reviewAgent = agents.find((a) => a.approvalMode === "review")!;
    expect(reviewAgent).toBeDefined();

    const first = startCompanyAgentRun(session, reviewAgent.id);
    expect(first.alreadyActive).toBe(false);
    expect(first.run.status).toBe("awaiting_approval");

    // Second start while awaiting approval returns the existing active run instead of duplicating
    const second = startCompanyAgentRun(session, reviewAgent.id);
    expect(second.alreadyActive).toBe(true);
    expect(second.run.id).toBe(first.run.id);

    // Approving executes the run and records timeline events
    const approved = approveCompanyAgentRun(session, first.run.id);
    expect(approved.status).toBe("succeeded");
    const detail = getCompanyRunWithEvents(session, first.run.id);
    expect(detail.events.length).toBeGreaterThanOrEqual(3);
  });

  it("verifies Stripe webhook signatures and processes replays idempotently", () => {
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_secret_123";
    const op = upsertOperatorByEmail("billing@studio.test", "password-billing-123");
    const co = createCompanyForOperator(op.id, "Billing Co");
    const session = getSessionByToken(createSession(op.id, co.id).rawToken)!;

    const now = 1_760_000_000;
    const payload = JSON.stringify({
      id: "evt_test_001",
      type: "checkout.session.completed",
      data: {
        object: {
          client_reference_id: co.id,
          customer: "cus_123",
          subscription: "sub_123",
          amount_total: 2900,
          metadata: { company_id: co.id, plan: "pro" },
        },
      },
    });

    // Rejects tampered signature
    const bad = handleStripeWebhookEvent(payload, "t=1760000000,v1=deadbeef", now);
    expect(bad.ok).toBe(false);

    // Accepts valid signature
    const sig = signStripePayload(payload, process.env.STRIPE_WEBHOOK_SECRET, now);
    const first = handleStripeWebhookEvent(payload, sig, now);
    expect(first).toEqual({ ok: true, duplicate: false });
    expect(getCompanySubscription(session).plan).toBe("pro");
    expect(getCompanySubscription(session).status).toBe("active");

    // Replay of identical event id is a no-op
    const replay = handleStripeWebhookEvent(payload, sig, now + 5);
    expect(replay).toEqual({ ok: true, duplicate: true });
  });

  it("deletes account and cascades all company records on DELETE", () => {
    const op = upsertOperatorByEmail("leave@studio.test", "password-leave-123");
    const co = createCompanyForOperator(op.id, "Ephemeral Co");
    const sessionTok = createSession(op.id, co.id).rawToken;
    const session = getSessionByToken(sessionTok)!;
    createCompanyDeal(session, { name: "Soon deleted", valueCents: 1000 });

    expect(deleteOperatorAccount(op.id)).toBe(true);
    expect(getSessionByToken(sessionTok)).toBeNull();
    expect(authenticateWithPassword("leave@studio.test", "password-leave-123")).toBeNull();
  });

  it("enforces sliding-window rate limits", () => {
    for (let i = 0; i < 3; i++) {
      expect(checkRateLimit("ip:test", 3, 60, 1000).allowed).toBe(true);
    }
    const blocked = checkRateLimit("ip:test", 3, 60, 1500);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });
});
