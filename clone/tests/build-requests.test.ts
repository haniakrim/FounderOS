import { describe, expect, it, beforeEach } from "vitest";
import { resetDbForTests } from "../lib/db";
import {
  AccessError,
  createBuildRequest,
  listBuildRequests,
  updateBuildRequestStatus,
  type BuildRequestTeamSize,
} from "../lib/data";
import { checkRateLimit, resetRateLimitsForTests } from "../lib/rate-limit";
import { createCompanyForOperator, upsertOperatorByEmail } from "../lib/auth";
import type { AuthPrincipal } from "../lib/authz";

function ownerPrincipal(
  principal: { id: string; email: string },
  companyId: string,
): AuthPrincipal {
  return {
    operatorId: principal.id,
    email: principal.email,
    role: "owner",
    companyId,
  };
}

const baseInput = {
  name: "Ada Operator",
  email: "ada@prospect.test",
  companyName: "Prospect Studio",
  teamSize: "6_15" as BuildRequestTeamSize,
  note: "Launch funnel by end of quarter.",
};

describe("build requests (Done for You intake)", () => {
  beforeEach(() => {
    resetDbForTests(":memory:");
    resetRateLimitsForTests();
  });

  it("creates a public lead with dfy_form sourcing and camelCase columns", () => {
    const req = createBuildRequest(baseInput);
    expect(req.id.startsWith("breq_")).toBe(true);
    expect(req.source).toBe("dfy_form");
    expect(req.status).toBe("new");
    expect(req.teamSize).toBe("6_15");
    expect(req.note).toBe("Launch funnel by end of quarter.");
  });

  it("409s a second open request for the same lowercased email, then frees it once archived", () => {
    createBuildRequest(baseInput);
    try {
      createBuildRequest({ ...baseInput, email: "ADA@prospect.test" });
      throw new Error("expected duplicate to be rejected");
    } catch (err) {
      expect(err).toBeInstanceOf(AccessError);
      expect((err as AccessError).status).toBe(409);
    }

    const op = upsertOperatorByEmail(
      "owner@matchco.test",
      "password-owner-123",
    );
    const co = createCompanyForOperator(op.id, "Match & Co.");
    const principal = ownerPrincipal(op, co.id);

    const rows = listBuildRequests(principal);
    expect(rows).toHaveLength(1);

    updateBuildRequestStatus(principal, rows[0].id, "archived");
    const second = createBuildRequest(baseInput);
    expect(second.status).toBe("new");
  });

  it("404s a status update for an unknown id and gates reads to owners", () => {
    const op = upsertOperatorByEmail(
      "owner@matchco.test",
      "password-owner-123",
    );
    const co = createCompanyForOperator(op.id, "Match & Co.");
    const principal = ownerPrincipal(op, co.id);

    try {
      updateBuildRequestStatus(principal, "breq_missing", "replied");
      throw new Error("expected missing id to be rejected");
    } catch (err) {
      expect(err).toBeInstanceOf(AccessError);
      expect((err as AccessError).status).toBe(404);
    }

    const created = createBuildRequest(baseInput);
    const rows = listBuildRequests(principal);
    expect(rows).toHaveLength(1);
    const updated = updateBuildRequestStatus(principal, created.id, "booked");
    expect(updated.status).toBe("booked");
    expect(updated.updatedAt).toBeGreaterThan(0);

    const memberOp = upsertOperatorByEmail(
      "member@matchco.test",
      "password-member-123",
    );
    const memberCo = createCompanyForOperator(memberOp.id, "Member Co.");
    const member: AuthPrincipal = {
      operatorId: memberOp.id,
      email: memberOp.email,
      role: "member",
      companyId: memberCo.id,
    };
    expect(() => listBuildRequests(member)).toThrowError(AccessError);
  });

  it("rate limits build_request submissions to 5 per hour window", () => {
    let allowed = 0;
    let blocked = false;
    for (let i = 0; i < 6; i++) {
      const res = checkRateLimit("build_request:203.0.113.9", 5, 3600);
      if (res.allowed) allowed++;
      else blocked = true;
    }
    expect(allowed).toBe(5);
    expect(blocked).toBe(true);
  });
});
