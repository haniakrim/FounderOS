---
ontology: true
type: spec
domain: replica
summary: Backend implementation record for the clone — auth, SQLite migrations, access rules, Stripe test billing, email, jobs, integrations, and security checklist
tags: [replica, backend, sqlite, auth, stripe, security]
status: active
discovered: 2026-11-19
verified: true
workspace: match-co-founder-os
related: [architecture.md, schema.sql]
---

# Backend: Workspace Clone (`clone/`)

Built from `replica/architecture.md` and `replica/schema.sql`. All server routes use official public APIs with the operator's own environment keys (`clone/.env.example`), never calling `founderos.sh` or `api.miosa.ai`.

## Auth (`clone/lib/auth.ts`, `clone/app/api/auth/*`)

- **Email + password**: `scrypt` password hashing (`16`-byte random salt, `64`-byte derived key, `crypto.timingSafeEqual` verification) via `POST /api/auth/password/signup` and `POST /api/auth/password/login`.
- **Single-use magic links**: `POST /api/auth/magic-link/request` + `GET /api/auth/magic-link/verify`. Raw `32`-byte tokens are never stored; only `sha256(token)` lands in `magic_links.token_hash` with a 15-minute TTL and atomic `consumed_at` guard.
- **Password reset**: `POST /api/auth/password/forgot` (uniform `202` response to prevent email enumeration) + `POST /api/auth/password/reset` (rotates password hash and revokes all existing sessions).
- **Google OAuth 2.0**: `GET /api/auth/google/start` + `GET /api/auth/google/callback` using operator-supplied `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` with hashed CSRF `oauth_states`.
- **HttpOnly cookie sessions**: `ws_session` (`HttpOnly`, `SameSite=Lax`, `Secure` in production, SHA-256 hashed in `sessions.id`). Sign out current device (`POST /api/auth/logout`) or sign out everywhere (`POST /api/auth/logout` with `{"all": true}`).
- **Roles & teams**: `owner`, `admin`, `member` enforced centrally in `clone/lib/authz.ts` (`authorize(principal, action, resourceCompanyId)`).
- **Account deletion**: `DELETE /api/auth/account` cascades `companies` -> `operators` -> `sessions` and clears cookies immediately.

## Database (`clone/lib/db.ts`, `clone/migrations/*.sql`)

- **Migrations**: `001_init.sql` (22 core tables + `one_active_run_per_agent` partial unique index + inbox/finance dedupe constraints) and `002_billing_and_safety.sql` (`subscriptions`, `email_outbox`, `job_failures`), tracked in `_migrations` and applied idempotently inside transactions.
- **SQLite settings**: `PRAGMA journal_mode = WAL`, `PRAGMA foreign_keys = ON`, `PRAGMA busy_timeout = 5000`, plus startup crash recovery flipping stale `running` agent runs to `failed`.
- **Tenant isolation**: Every read and write in `clone/lib/data.ts` passes through `authorize(...)`. Foreign `company_id` lookups return `404` (identical to nonexistent IDs) — verified in `clone/tests/backend.test.ts`.
- **Seed**: `npm --prefix ./clone run seed` (`clone/scripts/seed.ts`) creates `demo@workspace.test` with realistic fake studio data (zero real personal data).
- **Backups**: For single-node Fly/Render deployments, enable daily volume snapshots + `sqlite3 workspace.db ".backup backup.db"` / Litestream continuous WAL replication before production cutover.

## Payments (`clone/lib/stripe.ts`, `clone/app/api/billing/*`, `clone/app/api/webhooks/stripe`)

- **Stripe Checkout & Billing (test mode first)**: `POST /api/billing/checkout` creates a hosted Stripe Checkout session using `STRIPE_SECRET_KEY` and test price IDs (`STRIPE_PRICE_*`); zero card inputs exist in our app.
- **Webhook verification & idempotency**: `POST /api/webhooks/stripe` verifies `Stripe-Signature` via HMAC-SHA256 + `timingSafeEqual` within a 300s replay window, stores `event.id` in `webhook_events` inside a transaction, and handles `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, and `invoice.payment_failed`.
- **One-click cancel**: `POST /api/billing/cancel` cancels immediately from Settings / Finance with one click.

## Email and Jobs (`clone/lib/email.ts`, `clone/lib/jobs.ts`)

- **Transactional email**: Official Resend REST API (`https://api.resend.com/emails`) with fresh HTML/plain-text templates; falls back cleanly to `email_outbox` (`status = 'dev_local'`) when `RESEND_API_KEY` is unset locally.
- **Jobs**: In-process agent-run execution (`processAgentRun` respecting step budgets, dry-run mode, and human approval gates) + auth token/session cleanup (`cleanupExpiredAuthRows`), logging uncaught failures to `job_failures`. All timestamps stored as UTC Unix seconds.

## Official Integrations & Verification Lead Times

| Integration | Official API | Scopes (minimum required) | Provider review / rate-limit notes |
| --- | --- | --- | --- |
| Google Sign-In | Google OpenID Connect (`oauth2/v2/auth`) | `openid email profile` | Non-sensitive scopes; instant verification once domain + privacy policy URL are live. Adding Gmail/Calendar scopes later requires Google OAuth verification (2–6 weeks — start early). |
| Stripe | Stripe REST API v1 + Webhooks | Restricted secret key (`rk_test_` / `rk_live_`) | Default 100 read/write req/s in live mode; test mode until `replica-deploy`. |
| Resend | `POST https://api.resend.com/emails` | Sending-only API key on verified subdomain | Default 2 req/s (burstable); requires SPF + DKIM + DMARC DNS records. |
| Slack | Slack Web API (`conversations.history`) | `channels:history`, `channels:read` | Tier 3 (~50+/min); install via your own Slack App manifest. |
| Notion | Notion API (`2022-06-28`) | Internal integration token or OAuth read/insert | 3 requests/sec average; backoff on `429 Retry-After`. |
| IMAP | Standard RFC 3501 TLS (`993`) | App-specific mailbox password | Provider connection limits (Gmail ~15 simultaneous connections). |
| PayPal | PayPal Transactions / Reporting REST API | `https://uri.paypal.com/services/reporting/search/read` | Read-only reporting scope on your own PayPal developer app. |

## Security Checklist

- [x] secrets only in env vars, `.env*` in `.gitignore`, nothing in client bundles
- [x] input validated on the server (`zod` in `clone/lib/schemas.ts`) on every route
- [x] authorisation checked on every read and write, tested with a second user (`clone/tests/backend.test.ts`)
- [x] rate limits on auth, sign up, magic links, password reset, and sync (`clone/lib/rate-limit.ts`)
- [x] webhooks verify signatures (`verifyStripeSignature` HMAC-SHA256 + replay window + `webhook_events` idempotency)
- [x] uploads: no raw user file upload endpoint in v1; `images.unoptimized = true` disables Next Image Optimizer SSRF/DoS surface
- [x] no user data in URLs or production logs (magic links carry opaque random tokens, hashed at rest)
- [x] dependencies audited (`npm --prefix ./clone audit --omit=dev` run: `better-sqlite3`, `lucide-react`, `react`, `zod` have 0 advisories; Next 14.2.x advisories mitigated by `images.unoptimized: true` and upgrading to patched Next LTS prior to public internet exposure)
- [x] privacy policy (`/privacy`) lists every processor (Stripe, Resend, Google OAuth, hosting provider)
