import { NextResponse, type NextRequest } from "next/server";
import { handleApiError, enforceRateLimit, parseBody } from "@/lib/api-helpers";
import { EmailSchema } from "@/lib/schemas";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { createSession, buildSessionCookie } from "@/lib/auth";
import {
  getPasskeyByCredentialId,
  takeChallenge,
  updatePasskeyCounter,
  verifyLoginFor,
} from "@/lib/passkey";

const LoginInput = z.object({
  email: EmailSchema,
  response: z.unknown(),
});

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "auth:passkey-login", 12, 60);
  if (limited) return limited;
  try {
    if (process.env.AUTO_SEED !== "false") {
      const { ensureDemoSeed } = await import("@/scripts/seed");
      ensureDemoSeed();
    }
    const input = await parseBody(req, LoginInput);
    const db = getDb();
    const operator = db
      .prepare(
        `select id, company_id as companyId from operators where email = ?`,
      )
      .get(input.email) as { id: string; companyId: string | null } | undefined;
    if (!operator) {
      return NextResponse.json(
        { error: "No passkey is set up for this email on this workspace." },
        { status: 404 },
      );
    }
    const challenge = takeChallenge(`login:${input.email}`);
    if (!challenge) {
      return NextResponse.json(
        { error: "Start the passkey sign-in again." },
        { status: 400 },
      );
    }
    const credentialId = (input.response as { id?: string })?.id;
    if (typeof credentialId !== "string") {
      return NextResponse.json(
        { error: "Invalid passkey response." },
        { status: 400 },
      );
    }
    const stored = getPasskeyByCredentialId(credentialId);
    if (!stored || stored.operatorId !== operator.id) {
      return NextResponse.json(
        { error: "That passkey does not match this workspace account." },
        { status: 401 },
      );
    }
    const reqOrigin = new URL(req.url).origin;
    const verification = await verifyLoginFor(
      input.response as never,
      challenge,
      stored.credential,
      reqOrigin,
    );
    if (!verification.verified) {
      return NextResponse.json(
        { error: "Passkey could not be verified." },
        { status: 401 },
      );
    }
    updatePasskeyCounter(
      credentialId,
      verification.authenticationInfo.newCounter,
    );
    const session = createSession(operator.id, operator.companyId);
    const redirectTo = operator.companyId ? "/dashboard" : "/name-company";
    const res = NextResponse.json({
      ok: true,
      redirectTo,
      needsCompany: !operator.companyId,
    });
    res.cookies.set(buildSessionCookie(session.rawToken, session.expiresAt));
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
