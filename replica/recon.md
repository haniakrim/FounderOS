---
ontology: true
type: reference
domain: replica
summary: Recon map of the hosted FounderOS platform at founderos.sh, built from public pages only (no login)
tags: [replica, founderos, recon, saas, auth]
status: active
discovered: 2026-11-18
verified: false
workspace: match-co-founder-os
related: []
---

# Recon map: FounderOS hosted platform (web)

Scope: the hosted FounderOS Business web app (auth + company workspace shell). The
MIT open-source self-host product (Next.js 14 + SQLite, in this workspace's repo) is a
close cousin and is used as secondary evidence; the hosted app itself is a separate,
newer React SPA (Vite/Rolldown + TanStack Router/Query + Radix, backend `api.miosa.ai`).

For: the user building their own version of the product.

Date: 2026-11-18

Rules note: recon used public pages and third-party public pages only. No login, no
JS bundles read, no network bodies captured. Screenshots in `replica/screens/` are
reference only and must never ship.

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | Live app shell | https://founderos.sh/ | HTML head + boot splash; chunk names reveal feature modules (machines, provisioning, operator, timeline, company-now, status-badge) |
| 2 | Sign-in screen | https://founderos.sh/login | Rendered + screenshot (S02). Full auth matrix observed |
| 3 | Signup screen | https://founderos.sh/signup | Rendered + screenshot (S03). Magic-link onboarding |
| 4 | Waitlist page | https://founderos.sh/waitlist | Loads to session-gate state only; Business-plan waitlist per third-party |
| 5 | Gated route test | https://founderos.sh/glados/roadmap | Redirects to `/login?next=/glados/roadmap`; roadmap exists behind auth |
| 6 | CSP headers | same | `wss://api.miosa.ai`, `*.sandbox.miosa.ai` frames: websocket app + sandboxed compute frames |
| 7 | GitHub README | https://github.com/Bennettxai/FounderOS | Public docs of the self-host sibling: module + integration list |
| 8 | Nautis comparison page | https://getnautis.com/compare/nautis-vs-founderos-sh | Third-party, competitor-written (biased); feature + Business-compute claims |
| 9 | Skool community | https://www.skool.com/foundeross/about | Positioning ("Run your company", AI context, SOPs), Premium $97/mo |
| 10 | This workspace repo docs | CLAUDE.md (local) | Confirms product family, demo mode, integrations env |

## Core loop

A founder signs in to their company workspace where departments (comms inbox, client
funnel, tasks, finance, social) run alongside AI agents on cloud computers/sandboxes;
the operator steers runs and knowledge becomes AI context. (Inferred; post-login UI not
observed. Highest confidence from the app's own footer: "cloud computers, sandboxes
and agents for your company".)

## Screens

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Boot splash | `/` before hydration | Brand + loading | logo mark, "FounderOS" wordmark, indeterminate bar, dark bg | loading |
| S02 | Session gate | `/`, `/waitlist` (during session check) | Resolve auth before routing | status "Checking your session", toast region | spinning (both visits, 20s+) |
| S03 | Sign in | `/login` (also `<gated>?next=`) | Auth: Google, passkey, email+password, magic link | centered card, Google button, passkey button, 2 inputs + password eye, primary pill CTA, forgot link, theme toggle, footer | empty (screenshot) |
| S04 | Create company | `/signup` | Magic-link signup; email first, name company after link | email input, "Email me a link" button, sign-in link, footer | empty (screenshot) |
| S05+ | Gated product screens | unknown (e.g. `/glados/roadmap`, waitlist post-auth) | dashboards, machines/computers, provisioning, operator, timeline | status-badge, company-now (chunk evidence) | NOT SEEN — login required |

States not recorded (need the user's own account on founderos.sh): logged-in dashboard,
agents/machines screens, roadmap, error/empty states, mobile.

## Flows

```
F01 Sign in
    S01/S02 -> S03 -> (gated app screen)
    happy path clicks: 2 (fill email, fill password, press Sign in = 2-3)
    edge: magic-link email round-trip; passkey; Google popup; forgot password; wrong password
F02 Create company
    S02 -> S04 -> email link (external) -> name company -> app
    happy path clicks: 1 + one click in the email link
    edge: email already used; expired link
F03 Open a gated route while signed out
    any route -> /login?next=<route> -> return to route after auth
    happy path clicks: 0 (automatic)
    edge: session check hangs (observed on / and /waitlist for 20s+)
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Button | pill primary (light fill), full-width quiet (dark), icon-only | default, focus ring on inputs | S02, S03 |
| Input | rounded, dark, focus ring; password with reveal (eye) toggle; helper link right-aligned (Forgot password?) | empty, focused | S02 |
| Card | centered auth card, ~440px, dark surface | S02 |
| Banner/header | logo left, Theme toggle right | S02, S03 |
| Footer | "FounderOS Business · cloud computers, sandboxes and agents for your company" | S02, S03 |
| Link | inline, underlined | S02, S03 |
| Toast region | "Notifications" aria region | all |
| Splash | logo + indeterminate bar in `#root` before app mounts | S01 |
| Theme | dark default; light/system; stored at `localStorage["founderos.theme"]` | all |
| Badge / status-badge | chunk module present (post-login; variant list not seen) | gated |
| Icons | lucide-style stroke (x, check, eye) | S02 |

## Inferred data model

```
Company   id, name, created_at
          evidence: /signup copy "We email you a link, then you name your company"
          confidence: high (hosted multi-tenant)
Operator  id, company_id, email; auth: google oauth, password hash, passkey credentials, magic-link token
          evidence: S03 auth matrix (Google, passkey, email+password, magic link)
          confidence: high
Session   id, operator_id, expires_at
          evidence: "Checking your session", `?next=` redirect on gated routes
          confidence: high
Machine   id, company_id, status (provisioning | running | stopped)
          evidence: app chunk `machines`, `provisioning`; "up to 100 computers" (third-party)
          confidence: medium (hosted term) / guess (fields)
Sandbox   id, machine_id, served in iframe at *.sandbox.miosa.ai
          evidence: CSP frame-src; "250 sandboxes" (third-party)
          confidence: medium / guess
Agent     id, company_id, name, skills[], status; lanes, run history
          evidence: README (roster, task lanes, run history) + Nautis (skills)
          confidence: medium (sibling product) / guess (hosted fields)
Run       id, agent_id, status, started_at, timeline of actions
          evidence: chunks `timeline`, `operator`; README "run history"
          confidence: medium / guess
Inbox     channel + message (IMAP/SMTP, Slack, WhatsApp per README)
          evidence: README, Nautis "one inbox for every channel"
          confidence: medium
Deal/Client (client funnel), Social account, Campaign, Brand deal, Finance entry (Stripe/PayPal)
          evidence: README/nautis; hosted parity assumed
          confidence: guess for hosted
Roadmap item (shipped | planned)
          evidence: /glados/roadmap behind login; third-party claim "15/22 shipped" (unverified)
          confidence: guess
```

Relationships: Company 1-n Operator; Company 1-n Machine 1-n Sandbox;
Company 1-n Agent 1-n Run; Company 1-n (Inbox | Deal | SocialAccount | Campaign |
BrandDeal | FinanceEntry).

## Feature matrix

See `features.csv`. Must: 18, should: 10, could: 5, skip: 5 (38 rows; `original` column holds yes / gated / skip — gated = rendered evidence exists but the screen itself was not seen without login).

## Out of scope (cannot or should not be cloned)

- The Miosa backend and its websocket protocol (`wss://api.miosa.ai`) — owned infra.
- Sandbox/cloud-computer execution (remote browsers in `*.sandbox.miosa.ai` iframes) —
  real infrastructure (hosting, isolation), not code.
- Google OAuth app credentials/theirs; your clone uses its own client IDs.
- The Skool community/network (331 members) and the done-for-you service ($5,800 claim).
- LLM gateway spend (third-party estimate $100–200/mo for a running instance).
- Third-party connector data and credentials (Stripe, PayPal, IMAP, Notion, Slack…).
- Business-plan managed hosting (behind waitlist; unfilled promise on their side too).

## Size

Screens seen: 4 (public) + ~15 gated screens evidenced without render.
Flows: 3 public (F01 auth, F02 signup, F03 gated redirect).
Entities: 10+ inferred, half guesses pending a logged-in session.

Hard parts: (1) cloud computers/sandbox isolation — hosting-level problem;
(2) the realtime websocket app protocol on `api.miosa.ai`; (3) provisioning
pipeline; (4) multi-tenant auth with four auth methods.

Size: **L** for a hosted twin (compute infra dominates). **M** if the clone is the
single-operator self-host shape (Next.js + SQLite, no compute infra) — that shape
already exists here as the MIT repo; a UI-parity rebuild is the realistic slice.

## Next step

`/replica-architect` (turn this map into a schema + stack plan). Before that, deciding
with a logged-in session would pin the gated screens: open the app with the user's own
account present, capture the dashboard/machines/agents screens, then re-run architect.
