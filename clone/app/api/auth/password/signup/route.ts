import { NextResponse, type NextRequest } from "next/server";
import {
  buildSessionCookie,
  createSession,
  upsertOperatorByEmail,
} from "@/lib/auth";
import { enforceRateLimit, handleApiError, parseBody } from "@/lib/api-helpers";
import { getDb } from "@/lib/db";
import { PasswordSignupInput } from "@/lib/schemas";

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "auth:signup", 8, 60);
  if (limited) return limited;

  try {
    const input = await parseBody(req, PasswordSignupInput);
    const existing = getDb()
      .prepare("select id from operators where email = ?")
      .get(input.email) as { id: string } | undefined;

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists. Sign in instead." },
        { status: 409 }
      );
    }

    const op = upsertOperatorByEmail(input.email, input.password, input.displayName);
    const session = createSession(op.id, null);
    const res = NextResponse.json({
      ok: true,
      redirectTo: "/name-company",
    });
    res.cookies.set(buildSessionCookie(session.rawToken, session.expiresAt));
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
