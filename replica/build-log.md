---
ontology: true
type: note
domain: replica
summary: Complete build log for Kovanel (clone/) across all public, workspace, governance, and launch screens
tags: [replica, kovanel, build-log, clone]
status: active
discovered: 2026-11-18
verified: true
workspace: match-co-founder-os
related: [recon.md, architecture.md, backend.md, parity.md]
---

# Build log: **Kovanel** (`clone/`)

| id | date | state | notes |
| --- | --- | --- | --- |
| `design` | 2026-11-18 | done | Token roles + component specs; upgraded to mineral-jade palette (`#3ed3a3` dark / `#0d6b4f` light) in `/replica-brand` with 0 AA failures across 28 dark+light pairs |
| `backend` | 2026-11-19 | done | SQLite WAL (`better-sqlite3`), 3 migrations (26 tables), `scrypt` password + SHA-256 cookie sessions + 15-min single-use magic links + Google OAuth + Stripe HMAC webhooks + Resend email + rate limits + 6/6 Vitest security/isolation tests |
| `S01/S04` boot & session gate | 2026-11-19 | done | Instant `/api/auth/session` check routing to `/dashboard`, `/name-company`, or `/login` without original's 20s+ hang |
| `S02` `/login` | 2026-11-19 | done | Password + single-use email link toggle, Google OAuth start, forgot-password link, `?next=` redirect, 0 axe violations |
| `S03` `/signup` & `/name-company` | 2026-11-19 | done | Email-first verification link or password signup -> company creation seeding lanes & starter agents |
| `S05` `/dashboard` (`Company now`) | 2026-11-19 | done | Operating KPI strip, waiting-approval banner, agent roster (`Start run` / `Dry run`), live run-event timeline |
| `S07` `/people` | 2026-11-19 | done | Team members, invites, `owner`/`admin`/`member` roles, per-person monthly spending caps |
| `S08/S09` `/agents` | 2026-11-19 | done | Agent roster, custom agent builder (`approvalMode` + `stepBudget`), task lanes, full run history + CSV export |
| `S10/S13` `/finance` | 2026-11-19 | done | Gross inflows, fees/refunds, net ledger, manual entries, Stripe status, 1-click plan cancellation, CSV export |
| `S11/S19` `/timeline` | 2026-11-19 | done | Filterable chronological audit log (`audit_events`) + recent agent run feed |
| `S12` `/approvals` | 2026-11-19 | done | `Waiting for approval` / `Previously decided` queues + editable `$5` per-run / `$20` daily / `$50` monthly guardrails |
| `S15` `/knowledge` | 2026-11-19 | done | Searchable company SOPs & playbooks with tags + CSV export |
| `S16` `/workflows` | 2026-11-19 | done | Saved repeatable agent workflows (`manual`, `daily`, `weekly`) with one-click `Run now` |
| `S18` `/settings` | 2026-11-19 | done | White-label workspace rename, full JSON & relational CSV exports, sign out everywhere, permanent GDPR cascade delete |
| `inbox`, `deals`, `tasks`, `social`, `integrations`, `roadmap` | 2026-11-19 | done | Unified inbox, 5-stage client funnel, 4-column task board, Growth/Content Lab/AdPilot, honest Integrations, Roadmap |
| `launch` (`/welcome`, `/pricing`, `/privacy`, `/terms`) | 2026-11-19 | done | Fix-led landing page, flat 3-tier pricing (`$0 / $29 / $79`), processor-complete legal pages |
