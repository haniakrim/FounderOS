---
ontology: true
type: spec
domain: replica
summary: Component specs for the FounderOS clone — primitives rebuilt as a system (roles, states, a11y) from the S01–S03 recon screenshots
tags: [replica, founderos, design-system, components, a11y]
status: active
discovered: 2026-11-18
verified: false
workspace: match-co-founder-os
related: [recon.md, architecture.md, design/tokens.json]
---

# Components: FounderOS clone

Rules from /replica-design: rebuild the **system** (roles, scale, patterns,
behaviour), never the brand (logo, icon set, illustrations, copy, accent
colour). Copy is written fresh from the architecture's route table. Icons:
Lucide (MIT, stroke, matches the recon's lucide-style icons). Font: Inter.
Accent stays the neutral placeholder (`--color-accent`) until /replica-brand.

Primitives are built with the vertical slice (milestone 1 of the
architecture), not standalone first: screens S01–S04 exercise every primitive
below on day one, and the workspace's vitest smoke tests become the design
check. Each primitive ships in `components/ui/` with the tokens import.

Tokens: see [tokens.json](design/tokens.json) / [tokens.css](design/tokens.css) /
[tailwind.theme.js](design/tailwind.theme.js). Dark theme defaults; `[data-theme="light"]` swaps
values. All colours are tokens; no raw hex in components. Motion: 120/200ms on
compositor properties only (`opacity`, `transform`). Focus ring = 2px accent
outline offset 2px, on every interactive element (focus-visible only).

## AppHeader

```
AppHeader
  anatomy   logo area (44px min hit) left; ThemeToggle + optional icon buttons right
  layout    height 64px, page-aligned padding 40px desktop / 16px mobile
  tokens    bg transparent, text text, border none (screenshot: no bottom edge)
  states    default; on gated routes it overlays page bg — no border so the card floats
  a11y      <header>, skip-to-content link first, logo link labelled product name
  used on   S01, S02, S03 (all screens seen)
```

## ThemeToggle

```
ThemeToggle
  variants  icon-only round button, 40px hit area
  states    default, hover (surface fill), focus-visible ring, pressed
  tokens    bg transparent → hover bg-surface, text text-muted → hover text
  data      stored at localStorage["founderos.clone.theme"]; system | dark | light; dark default
  note      original key was ["founderos.theme"] — fresh install, own key
  a11y      real <button aria-label>, no title-only state; announces via aria-pressed-style state text
  used on   S02, S03
```

## Splash

```
Splash
  purpose   instant first paint before the app mounts (original S01, before hydration)
  build     static shell in the layout: logo mark + wordmark centred, indeterminate bar
  states    loading → unmount when route/session resolves; never blocks interaction after ready
  tokens    bg bg, text text, bar = accent, bar width 88px height 2px
  a11y      aria-busy="true" on the region while visible
  used on   S01 (boot of every route)
```

## Button

```
Button
  variants  primary (accent pill), quiet (surface pill + border), ghost (text only), danger
  sizes     md 40px (input-height match), lg 48px (sole auth CTA), sm 32px (dense tables)
  states    default, hover (raise 1 tone), active (press: translateY 1px),
            focus-visible (2px accent ring), disabled (opacity .5, cursor not-allowed),
            loading (spinner inline, label kept for screen readers, aria-busy)
  tokens    primary: bg accent, text on-accent, radius pill, font sm/600
            quiet: bg surface, text text, border border, radius pill
            ghost: text text-muted, hover text
  a11y      real <button> or <a>; loading keeps label; min hit 40px
  used on   S02 (Continue with Google, passkey = quiet; Sign in = primary), S03 (Email me a link)
```

## AuthCard

```
AuthCard
  purpose   the centred card on /login, /signup, /name-company (recon S02–S04)
  layout    width 440px max, centred, page vertically centred; mobile: full-bleed, borderless at <640px
  regions   icon tile (48px circle, bg surface-2, lucide icon 24px, accent-muted)
            → title (xl/600) → one-line subtitle (sm, muted)
            → content area (providers, inputs, submit)
            → divider (optional) → footer swap-link (sm, accent, underlined)
  states    default; error (inline message row, danger, icon + text, below submit);
            loading (submit in loading state)
  tokens    bg surface, radius lg (24), shadow card, padding 40px desktop / 24px mobile
  a11y      <section aria-labelledby>, error message linked via aria-describedby + role="alert"
  used on   S02, S03 (screenshots)
```

## Input

```
Input
  anatomy   label (sm/500) left; optional helper link right-aligned (Forgot password?)
            required marker on label; field; inline error slot
  states    default (bg bg, border-input, placeholder-muted), hover border,
            focus (border accent + 1px ring, screenshot: focused field is visibly brighter),
            error (border danger + message), disabled, readonly
  sizes     height 40px, radius md (10), padding 12px
  tokens    border-input at 3:1 vs bg (checked); error text = danger on bg (AA checked)
  a11y      label + input paired with for/id; error via aria-describedby; type=password
            with <button aria-label="Show password"> reveal (lucide eye, screenshot seen)
  used on   S02 (email, password), S03 (email)
```

## Divider

```
Divider
  variants  plain (hairline) and labelled ("or" between providers and the form)
  tokens    border border; label text xs muted with bg surface to mask the line
  a11y      label variant: role="separator" aria-label; plain: decorative
  used on   S02 (labelled), S03 (plain above footer)
```

## TextLink

```
TextLink
  variants  inline (underlined, body copy), standalone (underlined, accent = CTA-ish link)
  states    default (accent), hover (brighter + underline thickened), focus-visible ring
  tokens    text accent (4.5:1 vs bg and surface — checked); underline offset 3px
  a11y      real <a>; external opens with rel="noreferrer"; target route = same window
  used on   S02 (Forgot password?, magic-link swap, footer), S03 (Sign in, Create your company)
```

## ToastRegion

```
ToastRegion
  purpose   the app has a persistent notifications region (recon: aria region on every screen)
  build     live region <div aria-live="polite"> top-right; toasts appear without focus steal
  variants  info, error, success (icon + text, border, surface bg, shadow pop)
  states    enter (fade+slide 200ms), auto-dismiss 6s (info) / sticky (error),
            dismiss button (icon-only, aria-label="Dismiss")
  a11y      announcements are text-only role, role="status"; errors role="alert"
  used on   S02, S03 (region seen on both)
```

## StatusBadge

```
StatusBadge
  purpose   pill label for resource states (machines, channels, agents). Screen not seen
            (gated) — spec is provisional, built from the chunk name + sibling products
  variants  pending (surface), running (success), error (danger), neutral (muted)
  tokens    radius pill, height 24px, padding 8px, text xs/500, bg {role}/12 fill, text {role}
  a11y      colour never alone: always pairs text with the state word; icon dot 4px
  used on   gated screens (machines, agents, inbox) — verify against a captured session
```

## EmptyState

```
EmptyState
  purpose   every board/inbox/funnel page needs one (not on original public screens)
  build     icon, one-line title (base/600), one-line hint (sm muted), optional action link
  a11y      no positive-only copy; plain text
  used on   all must-have screens from the architecture build order
```

## FormField errors + form contract (cross-cutting)

- inline error text: danger, sm, with lucide alert icon; `role="alert"`.
- submit disabled while pending; no double submits; errors land in the card, not a toast.
- required fields marked with `*` in the label (both screenshots do this).
- keyboard: tab order follows DOM; submit on Enter in any field; focus moves to error text.

## Deferred

- Icon set: lucide-react, stroke 1.75px, 20/24px sizes — the original's stroke style, an open
  set; never trace the FounderOS logo. Logo for the clone comes from /replica-brand.
- Provider tiles (Google/passkey): quiet Buttons with lucide/official open glyphs; the
  original's Google button uses its brand glyph — the clone uses Google's own open branding
  rules (the only third-party mark permitted), passkey uses lucide key-round.
- Primitives land in `components/ui/` during the vertical slice (architecture milestone 1);
  this file is the spec they are built + smoke-tested against.

## Additive slice: Done for You (2026-11-26)

Copy is written fresh for Match & Co. (never the original's). The offer card,
free cards and FAQ are static content on the marketing/pricing route; the
intake form is the only new primitive. Runtime colours live in
`app/globals.css` tokens — the Match & Co. palette there supersedes the
`tokens.json` accent placeholder (Kovanel-era; noted, not rewritten).

### OfferCard

```
OfferCard
  purpose   "three ways in" plan cards on the pricing section (recon S20)
  variants  free (title + 3 bullets + quiet CTA), paid (title + price tag, 5
            bullets, primary CTA, "most popular" pill)
  tokens    bg surface, 1px border, radius lg, padding 24; title base/600;
            bullets sm muted with lucide check 16px; price type xl/700;
            pill warning/12 fill + warning text; CTA per Button
  a11y      real list semantics for bullets; price announced as one string;
            pill is text, never icon-only
  states    default, hover (border on hover, no lift on free), CTA focus-visible
  used on   S20
```

### IntakeForm

```
IntakeForm
  purpose   book-a-call intake for the Done for You offer (recon S21, F07)
  variants  compact section form (#talk anchor)
  fields    name, email, company, team-size (5 pills: Just me / 2–5 / 6–15 /
            16–50 / 50+), note textarea (optional)
  tokens    FormField contract above; pill = secondary buttons with
            aria-pressed; submit = Button primary md; errors inline danger
  a11y      team-size as radiogroup (aria-checked pills, arrow keys); label +
            `*` on required; submit keeps label while pending; success swaps
            the card body for plain-text confirmation (role="status")
  states    empty, pending, inline field errors, 409 duplicate ("already have
            an open build"), success; offline handled by the browser
  used on   S21
```

### DisclaimerLine

```
DisclaimerLine
  purpose   honesty line under the offer cards ("Nothing is charged on this page…")
  tokens    text-muted, sm, no border, max-width ~70ch
  a11y      plain text, not fine print contrast risk — text-muted passes 7:1
  used on   S20
```

Design check for the slice: the S21 form rides the existing FormField
contract; clone smoke tests cover the route, and the contrast report above
(14 pairs, 0 failing AA, exit 0) covers the palette. Next step: `/replica-build`
for milestone 5 of the architecture build order.
