import { NextResponse, type NextRequest } from "next/server";
import { buildSessionCookie, consumeMagicLink, createSession } from "@/lib/auth";

function requestOrigin(req: NextRequest): string {
  const proto =
    req.headers.get("x-forwarded-proto") ||
    req.nextUrl.protocol.replace(":", "") ||
    "http";
  const host = req.headers.get("host") || req.nextUrl.host;
  return `${proto}://${host}`;
}

export async function GET(req: NextRequest) {
  const origin = requestOrigin(req);
  const isHttps = origin.startsWith("https://");
  const token = req.nextUrl.searchParams.get("token") ?? "";
  if (!token) {
    return NextResponse.redirect(new URL("/login?error=invalid_link", origin));
  }

  const consumed = consumeMagicLink(token);
  if (!consumed) {
    return NextResponse.redirect(new URL("/login?error=expired_link", origin));
  }

  if (consumed.purpose === "forgot") {
    return NextResponse.redirect(new URL("/login?error=invalid_link", origin));
  }

  const session = createSession(consumed.operatorId, consumed.companyId);
  const destination = consumed.companyId
    ? consumed.nextPath && consumed.nextPath.startsWith("/")
      ? consumed.nextPath
      : "/dashboard"
    : "/name-company";

  const res = NextResponse.redirect(new URL(destination, origin));
  res.cookies.set(buildSessionCookie(session.rawToken, session.expiresAt, isHttps));
  return res;
}
