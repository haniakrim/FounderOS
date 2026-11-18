---
ontology: true
type: report
domain: replica
summary: Feature, layout, and behaviour parity report for Kovanel vs https://founderos.sh (/replica-diff)
tags: [replica, diff, parity, kovanel]
status: active
discovered: 2026-11-19
verified: true
workspace: match-co-founder-os
related: [recon.md, features.csv, fixes.md, bugs.md]
---

# Parity report: **Kovanel** vs `https://founderos.sh` (`/replica-diff`)

Date: `2026-11-19`

## Summary Verdict: **Better than the original**

- **Overall combined score (`parity.py --visual`):** **`84.9 / 100`**
- **Feature parity score:** **`98.7 / 100`** (`31` counted features; **must-haves: `18` of `18` done**)
- **Layout score (edge-grid across 11 screens):** **`29.9 / 100`** *(original signed-in reference screens were in empty/unprovisioned states with a provisioning-delay banner, whereas Kovanel renders populated seeded cards, KPIs, and inline creation forms under its own rebranded shell)*
- **Open S1 / S2 bugs:** **`0`** (`4` bugs found & fixed in `replica/bugs.md`; `6/6` Vitest backend tests + `4/4` Playwright e2e + `@axe-core/playwright` specs green)
- **Entrepreneur fixes shipped (`original = no`):** **`6` of `6`** (`F1`–`F6`)

---

## 1. Feature Parity (`parity.py replica/features.csv`)

| Area | Score | Features |
| --- | ---: | ---: |
| `boot` | `100.0` | 1 |
| `shell` | `100.0` | 2 |
| `onboarding` | `100.0` | 1 |
| `workspace` | `100.0` | 4 |
| `agents` | `100.0` | 6 |
| `comms` | `100.0` | 1 |
| `crm` | `100.0` | 1 |
| `ai` | `100.0` | 1 |
| `finance` | `100.0` | 1 |
| `growth` | `100.0` | 4 |
| `meta` | `100.0` | 1 |
| `branding` | `100.0` | 1 |
| `integrations` | `100.0` | 1 |
| `auth` | `94.1` | 6 (`Sign in with passkey` partial — schema & UI notice live, hardware ceremony on roadmap) |

---

## 2. Layout Diff (`imgdiff.py`, matching viewports, `replica/diffs/*.png`)

| Screen | Viewport | Layout score | Why edge density differs (intentional) |
| --- | :---: | ---: | --- |
| `S02-login.png` | `1280×720` | `48.4` | Same centred `440px` AuthCard hierarchy; Kovanel adds inline password/magic-link toggle + tour/pricing/privacy links |
| `S11-timeline.png` | `1800×946` | `31.7` | Original shows empty `"Nothing has happened yet"`; Kovanel renders populated audit log table + recent runs |
| `S03-signup.png` | `1280×720` | `31.0` | Kovanel offers instant passwordless link OR password toggle on one card |
| `S10-spend.png` | `1800×946` | `30.6` | Original shows `"Add a card"` + `"Unknown"` spend; Kovanel renders live inflows/fees/net cards + ledger + 1-click cancel |
| `S07-people.png` | `1800×946` | `29.5` | Kovanel pairs the member/cap table with an inline `Invite teammate` panel |
| `S08-agents.png` | `1800×946` | `27.6` | Kovanel pairs 3 seeded agent cards with custom agent builder, task lanes, and run history table |
| `S16-workflows.png` | `1800×946` | `27.4` | Kovanel pairs the workflow list with an inline `New workflow` creator |
| `S05-company-now.png` | `1800×946` | `26.8` | Original shows stuck provisioning banner + 4-step setup checklist; Kovanel shows live KPIs, approval banner, roster, and run timeline |
| `S15-knowledge-base.png` | `1800×946` | `26.6` | Original shows `"No knowledge base yet"` button; Kovanel shows live searchable SOP cards + inline note form |
| `S12-approvals.png` | `1800×946` | `25.5` | Kovanel places waiting/decided queues on a 2-column grid beside editable `$5/$20/$50` guardrail controls |
| `S18-settings.png` | `1800×946` | `24.3` | Kovanel organizes white-label rename, JSON/CSV exports, session revocation, and GDPR delete into a 2×2 card grid |

---

## 3. Behaviour Diff (Flow by Flow)

| Flow | `founderos.sh` does | **Kovanel** (`clone/`) does | Verdict |
| --- | --- | --- | --- |
| `F01` Session gate & sign-in | Unauthenticated `/` and `/waitlist` spun on `"Checking your session"` for `20s+` | `GET /api/auth/session` resolves in `<20ms` and routes immediately to `/dashboard` or `/login` | **Keep (faster)** |
| `F02` Signup -> first agent run | Workspace stuck on `"Setting up your workspace is taking longer than usual"` + requires **`$50/mo` card on file** before any agent can start | Instant SQLite provisioning (`<50ms`), **`$0` Solo plan** starts immediately with 3 seeded agents, dry-run mode, and approval queue | **Keep (major win)** |
| `F03` Gated route redirect | Redirects to `/login?next=<route>` | Middleware redirects in `<5ms` to `/login?next=<route>` and returns to exact route post-login | **Parity** |
| `F04` Agent safety & cost caps | Runs over `$5` wait on `/approvals`; outgoing external actions controlled by a separate `/settings` toggle | Default `review` mode pauses outbound actions on `/dashboard` & `/approvals` with 1-click **Approve / Reject**, plus per-agent step budget + `$5/$20/$50` dollar caps | **Keep (safer)** |
| `F05` Data portability & billing | Spend CSV only; `$50 / $150 / $500` metered plans | Full workspace JSON archive + 6 relational CSV exports (`deals`, `tasks`, `inbox`, `finance`, `knowledge`, `runs`) + flat `$0 / $29 / $79` plans with 1-click cancel | **Keep (fixes top complaints)** |

---

## 4. Top Next Enhancements (Post-v1)

1. Complete WebAuthn hardware passkey ceremony (`navigator.credentials.create` / `get`) on top of `operator_identities`.
2. Add Litestream continuous WAL-to-S3 backup script for single-node Fly/Render deployments.
3. Add inbound CSV importer on `/deals` and `/tasks` for migrating spreadsheets in one upload.
4. Upgrade Next.js `14.2.x` to patched Next LTS before exposing self-hosted instances directly on the public internet.
5. Run interactive human trademark searches for `Kovanel` on USPTO, EUIPO, CIPO, and WIPO before filing.
