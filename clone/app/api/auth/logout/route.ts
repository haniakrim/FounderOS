import { NextResponse, type NextRequest } from "next/server";
import {
  revokeAllSessionsForOperator,
  revokeSessionByToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { readRequestSession } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  const rawToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  let all = false;
  try {
    const body = (await req.json()) as { all?: boolean };
    all = Boolean(body?.all);
  } catch {
    all = false;
  }

  if (all) {
    const session = readRequestSession(req);
    if (session) {
      revokeAllSessionsForOperator(session.operatorId);
    }
  } else {
    revokeSessionByToken(rawToken);
  }

  const res = NextResponse.json({ ok: true });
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
