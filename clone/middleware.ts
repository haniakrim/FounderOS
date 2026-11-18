import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "ws_session";

const GATED_PREFIXES = [
  "/dashboard",
  "/agents",
  "/approvals",
  "/people",
  "/workflows",
  "/timeline",
  "/inbox",
  "/deals",
  "/tasks",
  "/knowledge",
  "/finance",
  "/social",
  "/integrations",
  "/roadmap",
  "/settings",
];

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isGated = GATED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (!isGated) {
    return NextResponse.next();
  }

  const hasCookie = Boolean(req.cookies.get(SESSION_COOKIE)?.value);
  if (!hasCookie) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/agents/:path*",
    "/approvals/:path*",
    "/people/:path*",
    "/workflows/:path*",
    "/timeline/:path*",
    "/inbox/:path*",
    "/deals/:path*",
    "/tasks/:path*",
    "/knowledge/:path*",
    "/finance/:path*",
    "/social/:path*",
    "/integrations/:path*",
    "/roadmap/:path*",
    "/settings/:path*",
  ],
};
