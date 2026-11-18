# Deploy checklist: **Kovanel** (`kovanel.com`)

Date: `2026-11-19`  App root: `clone/`  Go from user: **not yet** *(awaiting operator go-ahead per `/replica-deploy` & `AGENTS.md`)*

## Preflight (all verified locally on `2026-11-19`)

- [x] **e2e suite green:** `4 passed / 4` (`npm --prefix ./clone run e2e` — 18 screens scanned with `@axe-core/playwright`, 0 console errors, 0 `5xx` responses) + `6 passed / 6` Vitest backend/isolation tests (`npm --prefix ./clone test`)
- [x] **no open S1 or S2 bugs:** `0` open (`4` caught & fixed in `replica/bugs.md`)
- [x] **parity:** all must-haves done (`18/18`), feature score **`98.7 / 100`**, overall score **`84.9 / 100`** (`parity.py` exit `0`)
- [x] **rebrand sweep clean:** `python3 ~/.claude/skills/replica-brand/sweep.py clone --config replica/brand.json` -> `Clean. Nothing of the original's name, domain or colours found.` (exit `0`)
- [x] **store listing passes:** `python3 ~/.claude/skills/replica-launch/listing.py replica/launch/listing.json` -> `0 errors, 0 warnings` (exit `0`)
- [x] **production build passes:** `npm --prefix ./clone run build` -> `59/59` routes compiled cleanly (exit `0`)
- [x] **privacy policy and terms live, every processor listed:** `/privacy` and `/terms` live, naming Hosting provider, Stripe, Resend, and Google OAuth
- [x] **account deletion works:** `DELETE /api/auth/account` + Settings `Permanently delete account` cascades company, deals, tasks, runs, and sessions (verified in Vitest + Playwright)
- [x] **favicon, titles, OG metadata, emails, app icon are yours:** `clone/app/icon.svg` + `clone/lib/brand.ts` (`Kovanel`) + mineral-jade token system

---

## Production Cutover Steps (Operator Account Actions — Not Executed Until Your Go-Ahead)

- [ ] **Separate production volume & SQLite backups:** Provision a persistent volume on Fly.io or Render (`DATABASE_PATH=/data/workspace.db`, `AUTO_SEED=false`), enable daily volume snapshots + Litestream WAL replication, and run migrations automatically on server boot (`lib/db.ts`).
- [ ] **Environment variables set on host** (matching `clone/.env.example`):
  - `APP_URL=https://kovanel.com`
  - `DATABASE_PATH=/data/workspace.db`
  - `AUTO_SEED=false`
  - `SESSION_COOKIE_SECURE=true`
  - `RESEND_API_KEY` + `EMAIL_FROM=login@mail.kovanel.com`
  - `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET`
  - `STRIPE_SECRET_KEY` (`sk_live_...`) + `STRIPE_WEBHOOK_SECRET` (`whsec_...`)
  - `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_ANNUAL`, `STRIPE_PRICE_STUDIO_MONTHLY`, `STRIPE_PRICE_STUDIO_ANNUAL`
- [ ] **Stripe live mode:** Recreate `Kovanel Operator` (`$29/mo`, `$290/yr`) and `Kovanel Studio` (`$79/mo`, `$790/yr`), register webhook `https://kovanel.com/api/webhooks/stripe`, run one live test purchase, and refund it.
- [ ] **Google OAuth:** Add `https://kovanel.com` to Authorized JavaScript Origins and `https://kovanel.com/api/auth/google/callback` to Authorized Redirect URIs (`openid email profile` only).
- [ ] **Email sending domain:** Verify `mail.kovanel.com` in Resend.

---

## Domain & DNS Records (`kovanel.com` — Unregistered as of `2026-11-19`)

| Record | Name | Value | Purpose |
| --- | --- | --- | --- |
| `A` | `@` | `<Fly.io / Render dedicated IPv4>` | Canonical apex host (`https://kovanel.com`) |
| `AAAA` | `@` | `<Fly.io dedicated IPv6>` | IPv6 apex |
| `CNAME` | `www` | `kovanel.com` (301 redirect `www` -> apex) | Canonical host redirect |
| `TXT` | `send.mail` | `v=spf1 include:amazonses.com ~all` *(per Resend)* | SPF email authentication |
| `TXT` | `resend._domainkey.mail` | `<Resend DKIM public key>` | DKIM signing |
| `TXT` | `_dmarc` | `v=DMARC1; p=none; rua=mailto:dmarc@kovanel.com` | DMARC (tighten `p=quarantine` after 14 clean days) |

---

## First-Week Watch Checklist

- [ ] Error tracking (Sentry DSN wired to server error handler)
- [ ] 60s uptime checks on `https://kovanel.com/welcome` and `https://kovanel.com/api/auth/session`
- [ ] Privacy-friendly cookieless analytics (Plausible / Umami)
- [ ] Complete core flow (`Signup -> Name company -> Start run -> Approve -> Export JSON`) on live desktop and mobile Safari/Chrome
