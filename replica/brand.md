---
ontology: true
type: spec
domain: replica
summary: Rebrand specification for Kovanel — screened name, mineral-jade AA/AAA palette, logo brief, voice guide, and clean sweep verification
tags: [replica, brand, kovanel, palette, voice]
status: active
discovered: 2026-11-19
verified: true
workspace: match-co-founder-os
related: [fixes.md, brand.json, design/tokens.json]
---

# Brand specification: **Kovanel** (`/replica-brand`)

Date: `2026-11-19`

## 1. Name selection & screening (`2026-11-19`)

20 candidates were generated across 5 styles (descriptive, compound, invented, metaphor, verb) in `replica/brand-checks-raw.md` and filtered down to 5 finalists (`Kovanel`, `Rudderdesk`, `Steerledger`, `Chartkeel`, `Trimkeel`).

**Selected name: `Kovanel`** (`kovanel.com`) — a crisp 7-letter coined word (`ko-va-nel`) with zero phonetic, visual, or semantic overlap with the target app or its company, and zero collisions in business software, CRM, or AI-agent categories.

| Check | Where | Result (`2026-11-19`) |
| --- | --- | --- |
| US trademark | `tmsearch.uspto.gov` (Classes 9 & 42) | **to run** (0 public web index hits on `2026-11-19`; run interactive USPTO TESS/TMsearch before filing) |
| EU trademark | `euipo.europa.eu` eSearch / TMview | **to run** |
| Canada trademark | `ised-isde.canada.ca` CIPO database | **to run** |
| Global trademark | `branddb.wipo.int` WIPO Global Brand DB | **to run** |
| Domain (`.com`, `.app`, `.io`, `.sh`) | Verisign WHOIS, Google RDAP, NIC.io, NIC.sh | **Unregistered** across all four (`kovanel.com`, `kovanel.app`, `kovanel.io`, `kovanel.sh` checked `2026-11-19`) |
| App Store & Play | Apple iTunes Search API / Play Console | **App Store: 0 exact matches** (`2026-11-19`); **Google Play: to run** |
| Handles | GitHub, X, Instagram, TikTok | **GitHub `@kovanel` unregistered (`HTTP 404`, `2026-11-19`)**, 0 repos; **X/Instagram/TikTok: to run** (use `@kovanelhq` where gamer handle `kovanel` exists) |
| The web | `"kovanel" software OR workspace OR crm` | **0 software/CRM/AI products** (`2026-11-19`; only a personal *Teamfight Tactics* player handle outside Nice Classes 9 & 42) |

*Screening note: These are screening checks, not formal legal clearance. Commission a trademark attorney search in Classes 9 and 42 before commercial spend.*

---

## 2. Palette (Mineral Jade — distinct from original's periwinkle blue)

The target app uses pale periwinkle blue (`#a3c2f2` / `#8fb8f8`), which is listed in `replica/brand.json` `colors` so `sweep.py` blocks it. **Kovanel** uses mineral jade on deep slate-pine neutrals:

- **Dark (default):** `bg #111413`, `surface #1a1f1e`, `border #2a3230`, `border-input #5f6c68`, `text #f2f6f5`, `text-muted #9dada8`, `accent #3ed3a3`, `on-accent #082219`, `danger #f98d8d`, `success #5bd699`, `warning #f5c069`.
  - `contrast.py` result: **14 pairs, 0 failing AA** (all 12 text pairs achieve **AAA**, `7.13:1` to `17.01:1`).
- **Light (`[data-theme="light"]`):** `bg #f6f8f7`, `surface #ffffff`, `border #dfe6e3`, `border-input #596662`, `text #131917`, `text-muted #515e5a`, `accent #0d6b4f`, `on-accent #ffffff`, `danger #b3372f`, `success #16653e`, `warning #845814`.
  - `contrast.py` result: **14 pairs, 0 failing AA** (`5.62:1` to `17.81:1`).

---

## 3. Logo brief

- **Idea in one line:** An angled twin-facet compass needle inside a rounded square frame, symbolizing human-steered direction and bounded agent execution.
- **Mark type:** Geometric symbol + clean geometric grotesk wordmark (`Kovanel` in Inter SemiBold, tight `-0.02em` tracking).
- **Scale requirements:** Legible at `16×16` (`clone/app/icon.svg` uses 2px stroke geometry on `#111413` with `#3ed3a3` facet) and crisp at `1024×1024` opaque iOS icon.
- **Deliverables:** Vector SVG (`clone/app/icon.svg`), `1024×1024` opaque PNG app icon (`#111413` background, zero alpha for App Store Connect), `16/32/180` favicon set, `1200×630` OpenGraph card.
- **Differentiation guardrail:** Uses an asymmetric northeast compass diamond in mineral jade — shares zero geometry, letterform tricks, or periwinkle palette with the target app.

---

## 4. Brand voice & core UI strings

### Three voice pillars
1. **Steady, not stiff** — Speaks like a calm chief of staff; avoids breathless AI hype and exclamation marks.
2. **Candid, not technical** — Names exact states (`Not configured`, `Awaiting approval`, `10-step cap`) instead of hiding behind vague spinners.
3. **Respectful, not pushy** — Zero upgrade nagging, zero dark-pattern modals, one-click cancellation and export.

### Five Do / Don't pairs
| Do | Don't |
| --- | --- |
| *"Paused at approval gate: approve before external emails send."* | *"Your autonomous AI workforce is crushing your inbox!"* |
| *"Not configured — add IMAP_HOST in .env.local."* | *"Connected (demo preview)"* when no key is set |
| *"Flat workspace plan · $29/mo · cancel in one click."* | *"Starting at $9/seat/mo (billed annually, 5-seat minimum)."* |
| *"Download full JSON archive"* | Hiding exports behind support tickets |
| *"Email or password did not match any workspace account."* | Cryptic error codes or silent disabled buttons |

### 10 rewritten core strings in `clone/`
1. **Sign-in title:** `Sign in to Kovanel`
2. **Sign-in subtitle:** `Open your company workspace with your password or a single-use email link.`
3. **Sign-up CTA:** `Email me a verification link`
4. **Onboarding title:** `Name your company`
5. **Primary agent button:** `Start run` / `Dry run`
6. **Approval banner:** `1 agent run waiting for your approval — Nothing leaves your workspace until you approve queued actions.`
7. **Empty timeline:** `No agent has run yet — Start a run or dry run above and every step will appear here.`
8. **Empty funnel:** `No deals in your funnel yet — Add your first lead above or press Command+K from anywhere.`
9. **Sign-in error:** `Email or password did not match any workspace account.`
10. **Export CTA:** `Download full JSON archive`

---

## 5. Rebrand sweep

Verified with:
```bash
python3 ~/.claude/skills/replica-brand/sweep.py clone --config replica/brand.json
```
Result: `Clean. Nothing of the original's name, domain or colours found.` (Exit code `0`).
