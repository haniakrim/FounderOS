---
ontology: true
type: reference
domain: replica
summary: Architecture for the FounderOS clone rebuild — stack, SQLite schema, API routes, risks, build order
tags: [replica, founderos, architecture, sqlite, nextjs]
status: active
discovered: 2026-11-18
verified: false
workspace: match-co-founder-os
related: [recon.md]
---

# Architecture: FounderOS clone (a rebuild of founderos.sh's core features)

Slice from the recon: self-host parity (M) — single-operator product with the
departments + agents core loop. `company_id` sits on every row so a hosted
multi-tenant twin unlocks later without a migration. No cloud-computer/sandbox
infra (the recon's two `skip` rows); agent "runs" execute in-process instead.

## Stack

| layer    | choice                                                                     | why                                                                                             |
| -------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| web      | Next.js App Router + TypeScript                                            | the user's stack in this workspace; house rules (zod schemas, vitest smoke tests) already apply |
| database | SQLite via better-sqlite3 (`lib/db.ts`)                                    | one process, zero ops, WAL; the recon's hard parts are app-level, not DB-level                  |
| auth     | cookie sessions + magic link + password, Google OAuth + passkey as phase-2 | matches the original's four methods without vendor lock                                         |
| payments | Stripe Checkout + Billing                                                  | the recon's finance view already assumes Stripe; webhooks in                                    |
| email    | Resend                                                                     | magic links + reminders; SPF/DKIM on a subdomain                                                |
| jobs     | in-process worker loop (setInterval queue)                                 | single Node process keeps SQLite single-writer safe; swap to Inngest only if hosted             |
| hosting  | one Node server (Fly/Render) or the existing local install                 | self-host parity is the slice; Vercel only moves to hosted-twin                                 |

One database. No microservices. ORM: none — house `lib/db.ts` + zod schemas
(`lib/schemas.ts`) like the workspace.

## Schema

Tables: 23 (22 + `build_requests`, additive 2026-11-26, see the Done for You slice below). Access: data-layer checks (SQLite has no RLS) — one
`company_id`/`operator_id` check per query, mirroring the recon rule that a
404-vs-403 split exists: foreign and non-existent resources return the same 404.

SQL: see [schema.sql](./schema.sql) (first migration). Key constraints:

- one active run per agent: partial unique index on `agent_runs(agent_id)`
  where status in queued/running — the DB refuses double-run, not the UI.
- inbox + finance dedupe: `unique(company_id, channel_id, external_id)` and
  `unique(company_id, source, external_id)` — provider syncs are idempotent.
- times: integer UTC unix seconds everywhere; operators render in their zone.
- money: integer cents + currency column.
- crash recovery: boot marks `running` runs `failed` (single-writer invariant).

## API

| method path                                         | does                                             | who                 | input               | output                            | flow      |
| --------------------------------------------------- | ------------------------------------------------ | ------------------- | ------------------- | --------------------------------- | --------- |
| GET /api/auth/session                               | session check (the "Checking your session" gate) | cookie              | –                   | operator, company or 401          | F01       |
| POST /api/auth/magic-link/request                   | create + email magic link                        | public              | email               | 202                               | F01, F02  |
| GET /api/auth/magic-link/verify                     | consume token, set cookie                        | public (token)      | `?token=`           | redirect → /login or /signup-name | F01, F02  |
| POST /api/auth/magic-link/name-company              | finish signup: name the company                  | cookie (fresh link) | name                | session                           | F02       |
| POST /api/auth/password/login                       | password sign-in                                 | public              | email, password     | session                           | F01       |
| POST /api/auth/password/forgot                      | email reset link                                 | public              | email               | 202                               | F01 edge  |
| POST /api/auth/password/reset                       | set new password                                 | public (token)      | token, password     | session                           | F01 edge  |
| GET /api/auth/google/start → /callback              | OAuth login                                      | public              | state               | session                           | F01       |
| POST /api/auth/logout                               | kill session                                     | cookie              | –                   | –                                 | F01       |
| POST /api/agents                                    | create agent                                     | company             | name, kind, skills  | agent                             | core loop |
| POST /api/agents/:id/runs                           | start run (queue)                                | company             | –                   | run                               | core loop |
| GET /api/runs/:id                                   | run + timeline events                            | company             | –                   | run, events                       | core loop |
| GET/POST /api/inbox/channels                        | list/add channel (env keys only)                 | company             | kind, label         | channels                          | inbox     |
| GET /api/inbox                                      | merged message list                              | company             | `?unread`           | messages                          | inbox     |
| POST /api/inbox/sync                                | pull now                                         | company             | –                   | counts                            | inbox     |
| GET/POST /api/deals, PATCH /api/deals/:id           | funnel board                                     | company             | stage moves         | deal                              | funnel    |
| GET/POST /api/tasks, PATCH /api/tasks/:id           | task board                                       | company             | title, lane, status | task                              | tasks     |
| GET/POST /api/social/accounts…campaigns…brand-deals | growth surfaces                                  | company             | per resource        | records                           | social    |
| GET /api/finance                                    | finance view                                     | company             | `?from,to`          | entries                           | finance   |
| POST /api/webhooks/stripe                           | ingest Stripe events                             | Stripe (sig)        | event               | 200                               | finance   |
| GET/POST /api/knowledge                             | knowledge core v0                                | company             | title, body         | items                             | ai        |

Webhooks in: Stripe (signature + `webhook_events` idempotency table).
Webhooks out: none v1.
Jobs: inbox-sync every 5 min per connected channel; finance-sync every
10 min; agent-run worker (drains queue, writes run_events, one at a time);
magic-link/oauth-state cleanup hourly; daily reminders email.

## The parts that bite

- **magic-link abuse**: store sha256 token only, single-use `consumed_at`,
  15-min TTL, rate-limit request endpoint per email (password-reset enumeration).
- **OAuth/env**: every provider's client_id/secret/authorize/token URLs come
  from env; no hardcoded provider endpoints (swap providers per deployment).
- **enumeration**: foreign and non-existent resources return identical 404;
  403 only for "authenticated but lacks the specific ability".
- **idempotency**: Stripe webhook events keyed by event id; IMAP sync keyed by
  (channel, external_id); replays write nothing twice.
- **races**: one-active-run DB index; deal/task PATCHes take current status in
  the payload (optimistic) or use a `updated_at` guard.
- **SQLite single writer**: WAL + `busy_timeout` = 5s; all writes through one
  connection; the run worker is the only thing that flips run status mid-flight.
- **email deliverability**: Resend on a sending subdomain with SPF/DKIM/DMARC —
  magic links are the core signup path and must not land in spam.
- **time zones**: everything UTC in the DB; the UI renders `Intl.DateTimeFormat`
  with the operator's zone; DST is a render problem by design.
- **GDPR deletion**: `on delete cascade` from companies/operators covers every
  table; one script deletes operator → cascade.

## Build order

1. **Vertical slice** — S03 login (password), S04 magic-link signup → name
   company → dashboard shell with one agent run timeline. Tables: operators,
   companies, sessions, magic_links, agents, agent_runs, run_events. Routes:
   auth/session, magic-link request/verify/name-company, password login/logout,
   agents, runs. Screens S01–S04 from the recon + a new run list.
2. **Must-haves** — inbox channels + merged list (S: inbox), funnel deals,
   task board, knowledge core v0, finance view + Stripe webhook, social
   accounts/campaigns/brand deals.
3. **Should-haves** — Google OAuth, passkeys, agent lanes/skills, integrations
   surface, white-label, roadmap page, Content Lab/AdPilot v0.
4. **Fixes** from /replica-entrepreneur once it has run.

## Additive slice: Done for You offer (2026-11-26)

Stack delta: none — the slice rides the existing stack (Next.js App Router, SQLite via `lib/db.ts`, Resend). The offer card, the free cards and the FAQ are static content; only the intake needs data.

### Table (23rd)

`build_requests` — public intake for the $5,800 offer (recon S20/S21, flow F07). DDL in `schema.sql` (above, appended). Prospects submit before signup, so no owner row; operator-only read via a data-layer check. `companies.plan` already carries `'business'`, so a won build sets the prospect's company plan directly.

### Routes

| method path                   | what it does                                                                                                                  | who can call it | input                                            | output                  | flow |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------- | ------------------------------------------------ | ----------------------- | ---- |
| POST /api/build-requests      | create an open request; dedupe on email (409), rate-limit 5/h/IP; emails prospect confirmation + operator lead alert (Resend) | public          | zod: name, email, company_name, team_size, note? | `{ id, status: "new" }` | F07  |
| GET /api/build-requests       | list intake leads, newest first                                                                                               | owner operator  | —                                                | rows                    | F07  |
| PATCH /api/build-requests/:id | move status along new→replied→booked→won/archived                                                                             | owner operator  | zod: status                                      | row                     | F07  |
| email-out                     | confirmation to prospect; lead alert to operator                                                                              | —               | row                                              | 2 emails                | F07  |

### The parts that bite (additive)

- **Idempotency:** the DB partial unique on `lower(email)` while open is the dedupe; the API maps the SQLite constraint error to `409` with a "you already have an open build" message. Webhooks: none new.
- **Rate limits:** 5 submissions/hour/IP on the public POST — public intake, no session needed.
- **Email deliverability:** confirmation from the Resend subdomain, single link, no attachments; soft bounces retried once, hard bounces archived.
- **Multi-tenancy:** `source='dfy_form'` rows are operator-visible leads, not company data; if a prospect later signs up, signup can match by email and surface their request in their company view.
- **GDPR deletion:** `build_requests` holds prospect PII outside the operator cascade; deletion is operator-actioned (`status='archived'` or row delete by id).

### Build order (additive)

5. **DFY offer slice (S)** — S20 offer card + disclaimer (static), S21 intake form wired to `POST /api/build-requests` (zod validate, 5/h/IP rate limit, email dedupe → 409, Resend confirmation + operator alert), owner-side lead list + status patch. Screens S20/S21; table `build_requests`; routes 3 + email-out.

## Next step

`/replica-design` — tokens + component set from the recon's parts before
the vertical slice.
