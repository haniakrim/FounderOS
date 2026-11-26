---
ontology: true
type: spec
domain: replica
summary: Competitive pricing benchmark, billing complaint fixes, and Stripe product catalog for Kovanel
tags: [replica, launch, pricing, stripe, kovanel]
status: active
discovered: 2026-11-19
verified: true
workspace: match-co-founder-os
related: [../fixes.md, ../feedback.md, landing.md]
---

# Pricing & billing model: **Kovanel** (`/replica-launch`)

Date read: `2026-11-19` · competitor rows re-read `2026-11-26`

## 1. Public pricing benchmark (`2026-11-19`)

| Product | Entry tier | Paid tiers | Seat / usage catch | Source & date read |
| --- | --- | --- | --- | --- |
| **Target app (self-host + Skool + Business waitlist)** | `$0` MIT self-host (plus est. `$100–$200/mo` AI gateway spend) | `$97/mo` Skool Premium; Business managed tier behind waitlist; `$5,800` done-for-you call | Hosted compute gated behind waitlist; self-host requires operator's own AI spend | `https://www.skool.com/foundeross/about`, `https://getnautis.com/compare/nautis-vs-founderos-sh` (`2026-11-18`) |
| **Notion** | `$0` Free | `2026-11-19`: Plus `$12/seat/mo` (`$10` annual), Business `$24/seat/mo` (`$20` annual), Notion AI add-on. `2026-11-26` re-read: page shows **Plus `$10`/seat/mo, Business `$20`/seat/mo, Enterprise custom** with a credit system (`1,500` Standard + `500` Select credits per seat/mo) | Per-seat multiplier + AI credits | `https://www.notion.com/pricing` (`2026-11-19`, re-read `2026-11-26`) |
| **ClickUp** | `$0` Free Forever | `2026-11-19`: Unlimited `$10/user/mo` (`$7` annual), Business `$19/user/mo` (`$12` annual) + AI Brain add-on. `2026-11-26` re-read: tiers renamed and repriced — **Free `$0` / Core `$9/user/mo` / Business `$17/user/mo` / Enterprise custom / Max `$100/user/mo`, all billed yearly**; AI is a pooled-credit system (`1K–10K credits/user/mo`) with `$10` per extra `10K` credits | Same per-user billing + AI-credit spend on top | `https://clickup.com/pricing` (`2026-11-19`, re-read `2026-11-26`) |
| **HubSpot Starter / Pro** | `$0` Free tools for up to 2 users | `2026-11-19`: Starter `$20/seat/mo` (`$15` annual); Sales Pro `$100/seat/mo` (often 5-seat bundle). `2026-11-26` re-read of `hubspot.com/pricing` (lands on **Marketing Hub**): Free `$0` (2 users), Starter from `$7/mo/seat` (new-customer promo, from `$20`), Marketing Pro `$800/mo` incl 3 core seats + `$3,000` onboarding, Enterprise `$3,600/mo` + `$7,000` onboarding, AI via purchased **HubSpot Credits** packs | Steep jump from Starter to `4–5-figure` monthly tiers with paid onboarding | `https://www.hubspot.com/pricing` (`2026-11-19`, re-read `2026-11-26`) |

## 2. What reviewers said about price & billing (`replica/feedback.md`)

- **Price and paywalls:** **15 reviews across 5 sources** (`score 10.1`, avg `1.0*`) — operators cite 5-seat bundle jumps (going from 5 to 6 teammates doubling the bill to 10 seats), `$100–$200/mo` uncapped AI model spend, and aggressive in-app upgrade modals.
- **Billing, cancelling, and refunds:** **8 reviews across 4 sources** (`score 5.4`, avg `1.0*`) — operators report missing self-serve cancel buttons, annual lock-in after startup discounts expire, and AI-only support bots blocking refund requests.

## 3. Kovanel pricing model (flat per workspace, 3 tiers max)

- **Flat workspace pricing** (never per-seat).
- **2 months free on annual billing** (`10 × monthly`).
- **Zero in-app upsell modals.**
- **One-click self-serve cancellation** inside `/finance` (`POST /api/billing/cancel`) + clear renewal email via Resend 7 days before annual renewal.

| Tier | Who it is for | Monthly | Annual | Included |
| --- | --- | ---: | ---: | --- |
| **Solo** | Solo founders validating client ops | `$0` | `$0` | 1 operator, unlimited deals & tasks, 3 step-capped agents (`review` / `dry_run`), Knowledge Core, `Cmd+K` capture, unlimited JSON & CSV exports |
| **Operator** | 1–5 person companies running daily client ops | `$29/mo` | `$290/yr` | Up to 5 operators flat, unlimited custom agents & task lanes, IMAP/Slack/Stripe/PayPal/Notion connectors, approval queue |
| **Studio** | Micro-agencies managing campaigns & sponsorships | `$79/mo` | `$790/yr` | Up to 15 operators flat, Content Lab, AdPilot, brand-deal pipeline, white-label workspace identity, priority human engineer support |

## 4. Stripe products & prices for the operator to create

Create these in your Stripe Dashboard (**Test mode first**, then recreate in Live mode during `/replica-deploy`) and paste the `price_...` IDs into `clone/.env.local`:

1. Product **`Kovanel Operator`**:
   - `$29.00 USD / month` recurring -> `STRIPE_PRICE_PRO_MONTHLY`
   - `$290.00 USD / year` recurring -> `STRIPE_PRICE_PRO_ANNUAL`
2. Product **`Kovanel Studio`**:
   - `$79.00 USD / month` recurring -> `STRIPE_PRICE_STUDIO_MONTHLY`
   - `$790.00 USD / year` recurring -> `STRIPE_PRICE_STUDIO_ANNUAL`
3. Webhook endpoint: `https://kovanel.com/api/webhooks/stripe` subscribing to:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_failed`
   Copy signing secret (`whsec_...`) -> `STRIPE_WEBHOOK_SECRET`.
