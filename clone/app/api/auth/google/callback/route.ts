import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  buildSessionCookie,
  createSession,
  sha256Hex,
  upsertOperatorByEmail,
} from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (!code || !state || !clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", req.url));
  }

  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  const stateRow = db
    .prepare(
      "select id, next_path as nextPath, expires_at as expiresAt from oauth_states where state_hash = ?"
    )
    .get(sha256Hex(state)) as { id: string; nextPath: string | null; expiresAt: number } | undefined;

  if (!stateRow || stateRow.expiresAt <= now) {
    return NextResponse.redirect(new URL("/login?error=oauth_state_invalid", req.url));
  }
  db.prepare("delete from oauth_states where id = ?").run(stateRow.id);

  const tokenUrl =
    process.env.GOOGLE_TOKEN_URL?.trim() || "https://oauth2.googleapis.com/token";
  const userInfoUrl =
    process.env.GOOGLE_USERINFO_URL?.trim() ||
    "https://openidconnect.googleapis.com/v1/userinfo";
  const appUrl = process.env.APP_URL?.trim() || req.nextUrl.origin;

  const tokenRes = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: `${appUrl}/api/auth/google/callback`,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) {
    return NextResponse.redirect(new URL("/login?error=oauth_exchange_failed", req.url));
  }
  const tokens = (await tokenRes.json()) as { access_token?: string };
  if (!tokens.access_token) {
    return NextResponse.redirect(new URL("/login?error=oauth_exchange_failed", req.url));
  }

  const profileRes = await fetch(userInfoUrl, {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  if (!profileRes.ok) {
    return NextResponse.redirect(new URL("/login?error=oauth_profile_failed", req.url));
  }
  const profile = (await profileRes.json()) as {
    sub?: string;
    email?: string;
    name?: string;
  };
  if (!profile.email || !profile.sub) {
    return NextResponse.redirect(new URL("/login?error=oauth_profile_failed", req.url));
  }

  const op = upsertOperatorByEmail(profile.email, undefined, profile.name);
  db.prepare(
    `insert into operator_identities (id, operator_id, provider, external_uid)
     values (?, ?, 'google', ?)
     on conflict(provider, external_uid) do nothing`
  ).run(`idn_${crypto.randomUUID()}`, op.id, profile.sub);

  const session = createSession(op.id, op.companyId);
  const dest = op.companyId ? stateRow.nextPath || "/dashboard" : "/name-company";
  const res = NextResponse.redirect(new URL(dest, req.url));
  res.cookies.set(buildSessionCookie(session.rawToken, session.expiresAt));
  return res;
}
