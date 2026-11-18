---
ontology: true
type: spec
domain: replica
summary: Go-to-market launch plan for Kovanel — beta cohort, error/analytics telemetry, community outreach, and first-10-user onboarding
tags: [replica, launch, gtm, kovanel]
status: active
discovered: 2026-11-19
verified: true
workspace: match-co-founder-os
related: [../fixes.md, ../brand.md, landing.md, pricing.md]
---

# Launch plan: **Kovanel** (`/replica-launch`)

Date: `2026-11-19`

## 1. Pre-launch beta & telemetry gate
- Open `/signup` directly on the free **Solo** tier (no artificial waitlist wall — fixing a top complaint about the target's gated Business tier).
- Enable privacy-friendly, cookieless pageview & funnel events (Plausible or Umami self-hosted — zero EU cookie banner required) plus Sentry server/API error alerts routed to `support@kovanel.com`.
- Configure UptimeRobot / BetterStack 60-second checks on `GET /welcome` and `GET /api/auth/session`.

## 2. Communities where unhappy incumbent users already talk (from `replica/reviews.csv`)
1. **Hacker News (`Show HN`)** — threads where solo founders repeatedly ask for lightweight CRMs without 5-seat HubSpot/Asana traps (`HN #47385593`, `HN #50420749`) and safe human-in-the-loop agent governance (`HN #47915713`, `HN #46849838`).
2. **Open-source CRM & agent builders on GitHub / X** — operators frustrated by 5-daemon Docker setups (PostgreSQL + pgvector + Redis + Go + Elixir) who want a single Node + SQLite binary with instant JSON/CSV export.
3. **Indie micro-agency & solo-consultant communities** (r/SaaS, r/microsaas, Indie Hackers) — 1-to-5 person studios managing retainers across Gmail, Slack, and Stripe.

## 3. Show HN / Product Hunt launch post (leads with the fix, never names the target)

> **Title:** Show HN: Kovanel – A calm company workspace where AI agents stop at an approval gate
>
> **Body:**
> Most solo founders and 2–5 person studios are stuck between two bad options: messy spreadsheets, or 5-seat enterprise CRMs bolted onto autonomous agent loops that burn $150/mo in API retries and risk emailing clients unreviewed text.
>
> I built **Kovanel** (`kovanel.com`) on a single SQLite WAL store:
> - **Draft-first agents with hard step caps:** Agents triage threads, check stale deals, and draft next steps, then pause at `awaiting_approval` until you click Approve (or run in `dry_run` mode).
> - **Zero lock-in:** One-click full workspace JSON archive + relational CSV exports on every table.
> - **Flat workspace pricing:** Solo is $0; Operator is $29/mo flat for up to 5 teammates (never per seat), with 1-click cancel in Finance & Billing.
>
> Live tour and free Solo workspace at `https://kovanel.com/welcome` — would value blunt feedback on the approval-gate UX and export schema.

## 4. First 10 users by hand
1. Reach out 1-on-1 to 10 solo agency owners and technical founders who publicly posted about leaving multi-seat CRMs or building DIY Obsidian/Sheet pipelines.
2. Offer a 20-minute live onboarding call to import their existing deals CSV and write their first 3 Knowledge Core SOPs together.
3. Watch where they hesitate on `/signup` -> `/name-company` -> `/dashboard` -> **Approve run**, fix any friction the same day, and ask permission before quoting any real beta feedback on `/welcome`.
