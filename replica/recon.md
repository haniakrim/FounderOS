---
ontology: true
type: reference
domain: replica
summary: Complete recon map of https://founderos.sh — public screens (S01–S04) plus all signed-in screens (S05–S19) recorded via the operator's Chrome session
tags: [replica, founderos, recon, saas, auth, workforce]
status: active
discovered: 2026-11-18
verified: true
workspace: match-co-founder-os
related: [architecture.md, features.csv]
---

# Recon map: FounderOS hosted platform (`https://founderos.sh`)

Scope: the hosted FounderOS Business web app (`founderos.sh`), supplemented by its open-source self-host sibling (`Bennettxai/FounderOS`). All gated screens (`S05`–`S19`) were inspected read-only at human speed in the operator's signed-in Chrome session (`2026-11-19`) with zero private JS bundle inspection or private API traffic copying. Screenshots in `replica/screens/` are reference only and never ship.

## Sources

| #   | source                            | URL                                                                                                                                                 | notes                                                                                               |
| --- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 1   | Live app shell & Company now      | `https://founderos.sh/`                                                                                                                             | Signed-in home (`S01`, `S05`), All tools drawer (`S05b`), onboarding 4-step checklist               |
| 2   | Sign-in screen                    | `https://founderos.sh/login`                                                                                                                        | Public auth card (`S02`): Google, passkey, email+password, magic link                               |
| 3   | Signup screen                     | `https://founderos.sh/signup`                                                                                                                       | Email-first magic-link onboarding (`S03`)                                                           |
| 4   | Signed-in Workforce screens       | `https://founderos.sh/team-map`, `/people`, `/agents`, `/runs`, `/spend`, `/timeline`                                                               | Reference screenshots `S06`–`S11` recorded                                                          |
| 5   | Signed-in Build & Company screens | `https://founderos.sh/approvals`, `/billing`, `/settings/ai-keys`, `/knowledge-base`, `/workflows`, `/projects`, `/settings`, `/settings/audit-log` | Reference screenshots `S12`–`S19` recorded; live pricing `$50 / $150 / $500` observed on `/billing` |
| 6   | GitHub README & issues            | `https://github.com/Bennettxai/FounderOS`                                                                                                           | Self-host sibling modules (inbox, client funnel, tasks, finance, social)                            |
| 7   | Nautis comparison                 | `https://getnautis.com/compare/nautis-vs-founderos-sh`                                                                                              | Third-party feature & cost comparison                                                               |
| 8   | Skool community                   | `https://www.skool.com/foundeross/about`                                                                                                            | Community & positioning                                                                             |

## Core loop

An operator signs in to their company workspace (`Company now`), invites teammates with role & monthly spending caps (`People`), configures playbooks in the `Knowledge base`, runs or schedules `Agents` & `Workflows` across company operations (inbox, pipeline, tasks, finance), reviews runs over limits in `Approvals`, and tracks every dollar and change in `Spend`, `Timeline`, and `Audit log`.

## Complete Screen Inventory (`S01`–`S19`)

| ID    | screen         | route                 | purpose                                                                                 | key components                                                   | states seen                                                                       |
| ----- | -------------- | --------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `S01` | Boot splash    | `/` pre-hydration     | Brand mark + indeterminate bar                                                          | wordmark, bar                                                    | loading                                                                           |
| `S02` | Sign in        | `/login`              | Google, passkey, email+password, magic link                                             | AuthCard, quiet buttons, reveal input, pill CTA                  | empty (`S02-login.png`)                                                           |
| `S03` | Create company | `/signup`             | Magic-link signup -> name company                                                       | AuthCard, email input, pill CTA                                  | empty (`S03-signup.png`)                                                          |
| `S04` | Session gate   | `/` during auth check | Resolve session before routing                                                          | status text, toast region                                        | spinning                                                                          |
| `S05` | Company now    | `/` (signed in)       | Greeting, live strip (`Right now`), 4-step setup checklist, `All tools` drawer          | sidebar (12 links), `All tools` dialog (23 tools), status banner | provisioning delayed banner + empty (`S05-company-now.png`, `S05b-all-tools.png`) |
| `S06` | Team map       | `/team-map`           | Live canvas of people, agents, machines                                                 | header actions, empty CTA                                        | empty (`S06-team-map.png`)                                                        |
| `S07` | People         | `/people`             | Members, invites, roles, monthly caps                                                   | filter comboboxes, sortable table, Invite modal trigger          | 1 owner row (`S07-people.png`)                                                    |
| `S08` | Agents         | `/agents`             | Roster of AI agents, outcomes summary, `Run an agent`                                   | outcome counters, agent cards                                    | 2 agents (`S08-agents.png`)                                                       |
| `S09` | Runs           | `/runs`               | Every agent run (failed & waiting first)                                                | header CTA, empty state                                          | empty (`S09-runs.png`)                                                            |
| `S10` | Spend          | `/spend`              | Weekly chart/table, monthly budget (80% amber / 100% stop), spend by person, CSV export | week pager, chart/table tabs, person table, CSV link             | card-required banner + unknown spend (`S10-spend.png`)                            |
| `S11` | Timeline       | `/timeline`           | Filterable chronological event stream                                                   | person/machine/agent filters, kind pills                         | empty (`S11-timeline.png`)                                                        |
| `S12` | Approvals      | `/approvals`          | `Needs approval` / `Decided` tabs + `$5` per-run & `$20` daily agent limits             | tabs, approval table, limit inputs                               | empty queue + `$5/$20` defaults (`S12-approvals.png`)                             |
| `S13` | Billing        | `/billing`            | Plan selection (`Starter $50`, `Pro $150`, `Scale $500`), payment card, invoices        | 3 plan cards, invoice table                                      | no plan / card required (`S13-billing.png`)                                       |
| `S14` | AI keys        | `/settings/ai-keys`   | BYOK encrypted model keys (Anthropic, OpenAI, OpenRouter, DeepSeek, Mistral...)         | billing toggle switch, 7 provider rows (`Not set`)               | unconfigured (`S14-ai-keys.png`)                                                  |
| `S15` | Knowledge base | `/knowledge-base`     | Searchable company memory read by agents                                                | empty state CTA, 30-day trash section                            | empty (`S15-knowledge-base.png`)                                                  |
| `S16` | Workflows      | `/workflows`          | Saved repeatable agent tasks (manual or scheduled)                                      | workflows table, `New workflow` CTA                              | empty (`S16-workflows.png`)                                                       |
| `S17` | Projects       | `/projects`           | Group work, databases, files, and apps                                                  | sortable projects table                                          | empty (`S17-projects.png`)                                                        |
| `S18` | Settings       | `/settings`           | Company name, timezone, external-action switches, idle/run limits, delete company       | switches, inputs, danger delete section                          | populated defaults (`S18-settings.png`)                                           |
| `S19` | Audit log      | `/settings/audit-log` | Immutable `When                                                                         | Who                                                              | What happened` log                                                                | 3-column table | 8 real provisioning/auth events (`S19-audit-log.png`) |

## Observed Friction on Original (`founderos.sh`, `2026-11-19`)

1. **Provisioning hang on home screen:** `"Setting up your workspace is taking longer than usual"` + `"Could not load this — The machine list could not be loaded"` inside `All tools`.
2. **Hard paywall before first run:** `"No plan yet · add a card to start machines and agents"` — minimum plan is **Starter `$50/mo`** (`Pro $150/mo`, `Scale $500/mo`), with zero free tier to test an agent.
3. **20s+ session-gate delay** observed on unauthenticated `/` and `/waitlist`.

## Out of scope (`skip` in `features.csv`)

- Remote Linux VM / remote browser desktop infrastructure (`Sandboxes`, `Computers`, `Desktops`, `Machine provisioning`) — cloud VM hosting layer, replaced by fast in-process step-capped agent runs.
- Proprietary `api.miosa.ai` backend & Skool community/done-for-you consulting.

## Additive recon: hosted app login (S02b, 2026-11-26)

`app.founderos.sh/login` observed read-only (screenshot `replica/screens/S02b-app-login.png`). Differences vs the clone /login: (1) session gate — "Checking your session" renders before the card, signed-in users redirect to the app; (2) theme toggle in the header (clone already has `ThemeToggle` in `AppHeader` default); (3) show-password reveal + forgot link already matched. Both deltas adopted in `clone/app/login/page.tsx` (`SessionGate` component + `role="status"`, theme toggle covered).

## Additive recon: the Done for You offer (2026-11-26)

Operator brings the Done for You offer in scope (prior recon listed it out of scope). Copy captured verbatim from the live landing page (`founderos.sh/#pricing`), read-only scrape 2026-11-26.

### New sources

| #   | source                      | URL                             | notes                                                                                                                                            |
| --- | --------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 9   | Done for You offer card     | `https://founderos.sh/#pricing` | "Three ways in": Platform Free / Community Free / Done for You $5,800 (By call · Most popular)                                                   |
| 10  | Book-a-call form            | `https://founderos.sh/#talk`    | Name, Email, Company, Team size (Just me / 2–5 / 6–15 / 16–50 / 50+), Note → Request a call                                                      |
| 11  | FAQ ("Questions, answered") | `https://founderos.sh/`         | "I don't have time" answer repeats $5,800 + $500 tokens + CSM + platform fee from month two; FAQ claims ~25 founders; AI opex claim $100–$200/mo |

### Offer, verbatim (2026-11-26)

Card: **Done for You — $5,800** ("By call", "Most popular"). "We build your entire company on the FounderOS platform for you."

- The FounderOS Business plan, first month included
- $500 of tokens in that first month
- Your entire company built out on FounderOS
- A dedicated customer success manager
- From month two, the platform fee

Disclaimer on page: "Nothing is charged on this page. Done for You includes the first month of the Business plan with $500 of tokens; the platform fee applies after that."

Plan-naming note: the landing page and Compute section reference the **Business plan** (`up to 100 computers`, `250 sandboxes, 50 running at once`); the signed-in `/billing` recorded in S13 showed Starter $50 / Pro $150 / Scale $500. Whether the hosted ladder was renamed to a Business tier is unverified — re-read `/billing` on the next signed-in pass.

Compute claims attached to Business: 57 ms median time-to-ready sandbox (#1 of 28 on the ComputeSDK burst benchmark, run 2026-10-23), 100 computers, 250 sandboxes, 50 running at once; more on Enterprise.

### Screens (additive)

| ID    | screen                  | route                           | purpose                                                                                            | key components                     | states seen                                                  |
| ----- | ----------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------ |
| `S20` | Pricing & offer section | `https://founderos.sh/#pricing` | "Three ways in" cards (Platform Free / Community Free / Done for You $5,800) + disclaimer + 3 CTAs | offer cards, disclaimer line, CTAs | default expanded (live scrape 2026-11-26, not screenshotted) |
| `S21` | Book a call             | `https://founderos.sh/#talk`    | Done-for-you intake: Name, Email, Company, Team size, Note → Request a call                        | 5-field form, team-size pills      | empty seen; submitted state unverified                       |

### Flow (additive)

```
F07 Book a Done for You build
    S20 offer card -> S21 `#talk` form (5 fields) -> Request a call -> email reply schedules the call
    happy-path clicks: 3 (scroll anchor, fill, submit)
    edge: empty required fields on submit, team-size unset, note optional
```

### Components (additive)

- `OfferCard` — title, price tag ("By call"), popularity pill ("Most popular"), 5 bullets, CTA. S20; 3 variants (Free / Free / $5,800).
- `IntakeForm` — 5 fields + team-size pills + submit with success state. S21.
- `DisclaimerLine` — honesty line under the offer cards ("Nothing is charged on this page…").

### Feature matrix rows (additive)

| feature                                                                                                          | area      | priority | original | clone |
| ---------------------------------------------------------------------------------------------------------------- | --------- | -------- | -------- | ----- |
| Done for You offer card ($5,800; first Business month + $500 tokens; dedicated CSM; platform fee from month two) | marketing | must     | yes      | no    |
| Book-a-call intake form (name/email/company/team size/note → Request a call)                                     | marketing | must     | yes      | no    |
| Free platform / free community cards ("three ways in")                                                           | marketing | should   | yes      | no    |
| Compute gated to Business (up to 100 computers, 250 sandboxes, 50 concurrent)                                    | compute   | could    | yes      | no    |
| Verbatim Trustpilot reviews block                                                                                | marketing | could    | yes      | no    |
| FAQ block incl. done-for-you and AI-cost answers                                                                 | marketing | should   | yes      | no    |

### What cannot be cloned (additive)

Trustpilot profile and its verbatim reviews (reviewer- and Trustpilot-owned), the Skool community, Bennet Spooner's personal brand and cohort history (~25 founders), partner logos (third-party brands), and the compute infrastructure behind the 57 ms claim (owned infra; the number cites a third-party benchmark).

### Size (additive)

The done-for-you offer slice is **S (a weekend)**: one offer card, one 5-field intake form, a mail-out — no cart; the sale completes off-platform by call. The platform behind it remains the prior recon's **L**. On the local Match & Co. clone, the offer slice maps onto its existing marketing/booking routes; it is 3 fields short of the F-series forms it already has.
