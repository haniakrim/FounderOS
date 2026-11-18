import { NextResponse, type NextRequest } from "next/server";
import {
  buildSessionCookie,
  createSession,
  resetPasswordWithToken,
} from "@/lib/auth";
import { enforceRateLimit, handleApiError, parseBody } from "@/lib/api-helpers";
import { PasswordResetInput } from "@/lib/schemas";

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "auth:reset", 8, 60);
  if (limited) return limited;

  try {
    const input = await parseBody(req, PasswordResetInput);
    const updated = resetPasswordWithToken(input.token, input.password);
    if (!updated) {
      return NextResponse.json(
        { error: "This reset link is invalid or has already expired." },
        { status: 400 }
      );
    }

    const session = createSession(updated.operatorId, updated.companyId);
    const redirectTo = updated.companyId ? "/dashboard" : "/name-company";
    const res = NextResponse.json({ ok: true, redirectTo });
    res.cookies.set(buildSessionCookie(session.rawToken, session.expiresAt));
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
