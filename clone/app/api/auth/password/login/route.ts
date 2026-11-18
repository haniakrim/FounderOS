import { NextResponse, type NextRequest } from "next/server";
import {
  authenticateWithPassword,
  buildSessionCookie,
  createSession,
} from "@/lib/auth";
import { enforceRateLimit, handleApiError, parseBody } from "@/lib/api-helpers";
import { PasswordLoginInput } from "@/lib/schemas";
import { ensureDemoSeed } from "@/scripts/seed";

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "auth:login", 12, 60);
  if (limited) return limited;

  try {
    if (process.env.AUTO_SEED !== "false") {
      ensureDemoSeed();
    }
    const input = await parseBody(req, PasswordLoginInput);
    const auth = authenticateWithPassword(input.email, input.password);
    if (!auth) {
      return NextResponse.json(
        { error: "Email or password did not match any workspace account." },
        { status: 401 }
      );
    }

    const session = createSession(auth.operatorId, auth.companyId);
    const redirectTo = auth.companyId ? input.next ?? "/dashboard" : "/name-company";
    const res = NextResponse.json({
      ok: true,
      redirectTo,
      needsCompany: !auth.companyId,
    });
    res.cookies.set(buildSessionCookie(session.rawToken, session.expiresAt));
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
