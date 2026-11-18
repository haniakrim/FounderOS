import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { sha256Hex } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const authUrl =
    process.env.GOOGLE_AUTH_URL?.trim() || "https://accounts.google.com/o/oauth2/v2/auth";

  if (!clientId) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", req.url));
  }

  const rawState = crypto.randomBytes(24).toString("hex");
  const nextParam = req.nextUrl.searchParams.get("next");
  const nextPath =
    nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : null;

  getDb()
    .prepare(
      `insert into oauth_states (id, state_hash, purpose, next_path, expires_at)
       values (?, ?, 'login', ?, ?)`
    )
    .run(
      `oas_${crypto.randomUUID()}`,
      sha256Hex(rawState),
      nextPath,
      Math.floor(Date.now() / 1000) + 600
    );

  const appUrl = process.env.APP_URL?.trim() || req.nextUrl.origin;
  const redirectUri = `${appUrl}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state: rawState,
  });

  return NextResponse.redirect(`${authUrl}?${params.toString()}`);
}
