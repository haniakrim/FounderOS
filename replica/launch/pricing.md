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

Date read: `2026-11-19`

## 1. Public pricing benchmark (`2026-11-19`)

| Product | Entry tier | Paid tiers | Seat / usage catch | Source & date read |
| --- | --- | --- | --- | --- |
| **Target app (self-host + Skool + Business waitlist)** | `$0` MIT self-host (plus est. `$100–$200/mo` AI gateway spend) | `$97/mo` Skool Premium; Business managed tier behind waitlist; `$5,800` done-for-you call | Hosted compute gated behind waitlist; self-host requires operator's own AI spend | `https://www.skool.com/foundeross/about`, `https://getnautis.com/compare/nautis-vs-founderos-sh` (`2026-11-18`) |
| **Notion** | `$0` Free | Plus `$12/seat/mo` (`$10` annual), Business `$24/seat/mo` (`$20` annual), Notion AI add-on | Per-seat multiplier + separate AI add-on | `https://www.notion.com/pricing` (`2026-11-19`) |
| **ClickUp** | `$0` Free Forever | Unlimited `$10/user/mo` (`$7` annual), Business `$19/user/mo` (`$12` annual) + AI Brain add-on | Per-user billing + in-app upgrade prompts | `https://clickup.com/pricing` (`2026-11-19`) |
| **HubSpot Starter / Pro** | `$0` Free Tools | Starter `$20/seat/mo` (`$15` annual); Sales Pro `$100/seat/mo` (often 5-seat bundle) | Steep jump from Starter to multi-seat annual contracts | `https://www.hubspot.com/pricing` (`2026-11-19`) |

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
