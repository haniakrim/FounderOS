import { NextResponse, type NextRequest } from "next/server";
import { createCompanyForOperator, SESSION_COOKIE_NAME } from "@/lib/auth";
import { handleApiError, parseBody, readRequestSession } from "@/lib/api-helpers";
import { NameCompanyInput } from "@/lib/schemas";

export async function POST(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    if (!session) {
      return NextResponse.json({ error: "Sign in before naming your workspace." }, { status: 401 });
    }
    const input = await parseBody(req, NameCompanyInput);
    const rawCookie = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const company = createCompanyForOperator(session.operatorId, input.name, rawCookie);

    return NextResponse.json({
      ok: true,
      company,
      redirectTo: "/dashboard",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
