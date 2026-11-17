---
ontology: true
type: note
domain: replica
summary: Build log for the FounderOS clone — one line per screen/step, what is missing, what was harder than expected
tags: [replica, founderos, build-log, clone]
status: active
discovered: 2026-11-18
verified: false
workspace: match-co-founder-os
related: [recon.md, architecture.md, design/components.md]
---

# Build log

Format: one line per screen/step — ID, date, done or partial, missing pieces, surprises.

| id | date | state | notes |
| --- | --- | --- | --- |
| design | 2026-11-18 | done | tokens + component specs; dark + light both 0 AA failures; accent is a neutral placeholder (amber) pending /replica-brand |
| shell | 2026-11-18 | done | standalone Next.js 14 app at `clone/` (keeps `data/` and the existing repo untouched). Primitives in `components/ui/`, fake data layer with architecture signatures, `next dev` wired into `.claude/launch.json` as `clone-dev` |
| S02 login | 2026-11-18 | done | full auth card (quiet Google/passkey stubs, labelled divider, reveal input, amber pill CTA); flow click-through verified: splash → login → name-company → dashboard; screenshot `clone-screens/S02-login.jpg` (800x500 — pane buffer, diff against the 1280x720 reference needs a resize pass) |
| S15 dashboard | 2026-11-18 | done | roster (3 agents, skills, status badges), Start run → queued run + empty state in timeline; fake `startRun` guards double-run. Screenshot `clone-screens/S15-dashboard.jpg` |
| notes | 2026-11-18 | — | StatusBadge uses text + 4px dot + border instead of a 12% colour fill (Tailwind alpha modifiers don't resolve var() colours — agent reported, accepted for M1). Google/passkey buttons text-only until phase 2. Browser pane was backgrounded, so clicks were driven via eval; no console errors |
