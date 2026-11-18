import { NextResponse, type NextRequest } from "next/server";
import { deleteOperatorAccount, SESSION_COOKIE_NAME } from "@/lib/auth";
import { authorize } from "@/lib/authz";
import { readRequestSession } from "@/lib/api-helpers";

export async function DELETE(req: NextRequest) {
  const session = readRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.companyId) {
    const decision = authorize(session, "delete_account", session.companyId);
    if (!decision.ok) {
      return NextResponse.json({ error: decision.error }, { status: decision.status });
    }
  }

  deleteOperatorAccount(session.operatorId);
  const res = NextResponse.json({ ok: true, deleted: true });
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
