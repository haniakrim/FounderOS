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

## 1. Name selection & screening (`2026-11-19` · checks re-run `2026-11-26`)

20 candidates were generated across 5 styles (descriptive, compound, invented, metaphor, verb) in `replica/brand-checks-raw.md` and filtered down to 5 finalists (`Kovanel`, `Rudderdesk`, `Steerledger`, `Chartkeel`, `Trimkeel`).

**Selected name: `Kovanel`** (`kovanel.com`) — a crisp 7-letter coined word (`ko-va-nel`) with zero phonetic, visual, or semantic overlap with the target app or its company, and zero collisions in business software, CRM, or AI-agent categories.

| Check                                 | Where                                       | Result (`2026-11-19`)                                                                                                                                                      |
| ------------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| US trademark                          | `tmsearch.uspto.gov` (Classes 9 & 42)       | **to run** (0 public web index hits on `2026-11-19`; run interactive USPTO TESS/TMsearch before filing)                                                                    |
| EU trademark                          | `euipo.europa.eu` eSearch / TMview          | **to run**                                                                                                                                                                 |
| Canada trademark                      | `ised-isde.canada.ca` CIPO database         | **to run**                                                                                                                                                                 |
| Global trademark                      | `branddb.wipo.int` WIPO Global Brand DB     | **to run**                                                                                                                                                                 |
| Domain (`.com`, `.app`, `.io`, `.sh`) | Verisign WHOIS, Google RDAP, NIC.io, NIC.sh | **Unregistered** across all four (`kovanel.com`, `kovanel.app`, `kovanel.io`, `kovanel.sh` checked `2026-11-19`; `kovanel.com` re-checked `2026-11-26` — still `No match`) |
| App Store & Play                      | Apple iTunes Search API / Play Console      | **App Store: 0 exact matches** (`2026-11-19`, re-run `2026-11-26` — fuzzy hits are unrelated "kosher" apps); **Google Play: to run**                                                                                                     |
| Handles                               | GitHub, X, Instagram, TikTok                | **GitHub `@kovanel` unregistered (`HTTP 404`, `2026-11-19`, re-run `2026-11-26`)**, 0 repos; **X/Instagram/TikTok: to run** (use `@kovanelhq` where gamer handle `kovanel` exists)              |
| The web                               | `"kovanel" software OR workspace OR crm`    | **0 software/CRM/AI products** (`2026-11-19`; only a personal _Teamfight Tactics_ player handle outside Nice Classes 9 & 42)                                               |

_Screening note: These are screening checks, not formal legal clearance. Commission a trademark attorney search in Classes 9 and 42 before commercial spend._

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

| Do                                                                | Don't                                                         |
| ----------------------------------------------------------------- | ------------------------------------------------------------- |
| _"Paused at approval gate: approve before external emails send."_ | _"Your autonomous AI workforce is crushing your inbox!"_      |
| _"Not configured — add IMAP_HOST in .env.local."_                 | _"Connected (demo preview)"_ when no key is set               |
| _"Flat workspace plan · $29/mo · cancel in one click."_           | _"Starting at $9/seat/mo (billed annually, 5-seat minimum)."_ |
| _"Download full JSON archive"_                                    | Hiding exports behind support tickets                         |
| _"Email or password did not match any workspace account."_        | Cryptic error codes or silent disabled buttons                |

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

---

## 6. 2026-11-26 — Second rebrand: Match & Co.

Applied the Match & Co rebrand on top of the first Kovanel rebrand. Source of
truth (ground truth, already materialized on disk):

the materialized brand pack in the FounderOS workspace at `public/brand/matchco/` —
`matchco-brand-tokens.css` (four core colors: lavender `#A78BFA`, coral
`#FF6B8B`, apricot `#FFB17A`, soft-white `#FAF7FF`; signatures "Bots That
Work." / "Your AI Workforce. On Demand."), the logo/wordmark/symbol/favicon
SVGs, graphic-ribbon, orbs, glyphs, matchbots, and the app-icon PNGs.

What was done in `clone/`:

- **Assets**: full logo pack copied to `clone/public/brand/` (filenames kept);
  `clone/app/icon.svg` (Kovanel compass) fully replaced by
  `matchco-app-icon.svg`. No favicon `<link>` refs existed other than
  Next's automatic `app/icon.svg` route, so nothing else to repoint. The `public/brand/`
  SVGs are referenced as files (not inline), so the pack's internal gradient
  `id`s (`ait`, `aimg`, `sg`…) stay as-is; only one brand SVG (the app icon)
  is served per page origin, so no duplicate-gradient-`id` collision.
- **Tokens**: `clone/app/tokens.css` — dark `:root` is now a lavender-derived
  night palette, light is the soft-white core; both carry
  `--brand-gradient: linear-gradient(95deg,#a78bfa 0%,#ff6b8b 48%,#ffb17a 88%,#faf7ff 100%)`
  and `--brand-accent-glow: #a78bfa`. All radii/spacing/motion/fonts untouched.
- **Brand object**: `lib/brand.ts` → name `Match & Co.`, tagline `Your AI
  Workforce. On Demand.`, `themeStorageKey: "matchco.theme"`,
  `supportEmail: "support@matchco.example"`, `domain: "matchco.example"`.
  No `.example` domain is registered — the `.example` TLD is deliberate until
  the operator registers a real one; live-looking invented domains are not used.
- **Strings**: welcome FAQ, export filename (`matchco-workspace-export.json`),
  e2e spec email domain, `package.json` `"name": "matchco"`. NOTE:
  `clone/package-lock.json` keeps the stale `kovanel` name fields by design —
  regenerating npm lockfiles was out of scope; it has no runtime effect.
- **Palettes + verified contrast ratios** (WCAG AA, computed with a throwaway
  Node script; minima 4.5:1 body text, 3:1 UI/large):

| Pair | Dark ratio | Light ratio |
| --- | --- | --- |
| text / bg | 17.62 | 15.31 |
| text / surface | 16.76 | 16.22 |
| text / surface-2 | 15.63 | 14.15 |
| text-muted / bg | 10.40 | 5.56 |
| text-muted / surface | 9.90 | 5.89 |
| text-muted / surface-2 | 9.23 | 5.14 |
| accent / bg | 6.86 | 5.42 |
| accent / surface-2 | 6.09 | 5.01 |
| on-accent / accent | 5.96 | 5.75 |
| danger / surface | 8.23 | 5.18 |
| success / surface | 10.63 | 5.29 |
| warning / surface | 11.85 | 5.91 |
| border-input / bg | 3.53 | 5.42 |

Dark palette: bg `#141020`, surface `#1B1526`, surface-2 `#221B30`, border
`#2E2542`, border-input `#6F63A0`, text `#FAF7FF`, muted `#C7BCE0`, accent
`#A78BFA` (core), on-accent `#241C36`, danger `#FF8FA5`, success `#7DDAB5`,
warning `#FFC98F`. Light: bg `#FAF7FF` (core), surface `#FFFFFF`,
surface-2 `#F3EDFB`, border `#E4DCF2`, border-input `#7056B1`, text
`#241C36`, muted `#6B5E85`, accent `#7056B1` (lavender tonal adaptation for
AA-interactive on soft-white), on-accent `#FFFFFF`, danger `#C63652`, success
`#1E7A55`, warning `#8A5A14`. Zero AA failures, first run, no adjustments
needed.

- **One theme**: the brand is one system, two validated renderings (this
  app's existing dark/light toggle kept working — both attribute values now
  derive from the single Match & Co core-four palette).
- **Sweep**: `replica/brand.json`'s `colors` list still holds the *original*
  founderos.sh app's colors (`#a3c2f2 #8fb8f8 #f2b554 #a05e0d`), not the
  Kovanel jade hexes (`#111413 #1a1f1e #3ed3a3`), which were checked
  separately. Leaving the avoid/colors list untouched until the operator says
  otherwise; the Kovanel jade values were additionally verified absent from
  `clone/` outside `node_modules/.next`.
