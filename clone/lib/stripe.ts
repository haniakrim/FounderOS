import crypto from "node:crypto";
import { getDb } from "./db";

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export function verifyStripeSignature(
  rawBody: string,
  sigHeader: string | null,
  secret: string,
  toleranceSeconds = 300,
  nowSec = Math.floor(Date.now() / 1000)
): boolean {
  if (!sigHeader || !secret) return false;
  const parts = sigHeader.split(",").map((p) => p.trim());
  const timestampPart = parts.find((p) => p.startsWith("t="));
  const v1Parts = parts.filter((p) => p.startsWith("v1="));
  if (!timestampPart || v1Parts.length === 0) return false;

  const timestamp = Number(timestampPart.slice(2));
  if (!Number.isFinite(timestamp) || Math.abs(nowSec - timestamp) > toleranceSeconds) {
    return false;
  }

  const signedPayload = `${timestamp}.${rawBody}`;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(signedPayload, "utf8")
    .digest("hex");
  const expectedBuf = Buffer.from(expected, "hex");

  return v1Parts.some((part) => {
    const candidateHex = part.slice(3);
    if (candidateHex.length !== expected.length) return false;
    try {
      const candidateBuf = Buffer.from(candidateHex, "hex");
      return (
        candidateBuf.length === expectedBuf.length &&
        crypto.timingSafeEqual(candidateBuf, expectedBuf)
      );
    } catch {
      return false;
    }
  });
}

export interface StripeEventPayload {
  id: string;
  type: string;
  data: {
    object: Record<string, unknown>;
  };
}

export function handleStripeWebhookEvent(
  rawBody: string,
  sigHeader: string | null,
  nowSec = Math.floor(Date.now() / 1000)
): { ok: true; duplicate: boolean } | { ok: false; status: 400 | 503; error: string } {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return { ok: false, status: 503, error: "Stripe webhook secret is not configured." };
  }
  if (!verifyStripeSignature(rawBody, sigHeader, secret, 300, nowSec)) {
    return { ok: false, status: 400, error: "Invalid Stripe webhook signature." };
  }

  let event: StripeEventPayload;
  try {
    event = JSON.parse(rawBody) as StripeEventPayload;
  } catch {
    return { ok: false, status: 400, error: "Malformed JSON payload." };
  }
  if (!event?.id || !event?.type) {
    return { ok: false, status: 400, error: "Missing Stripe event id or type." };
  }

  const db = getDb();
  const tx = db.transaction(() => {
    const existing = db
      .prepare("select id from webhook_events where id = ?")
      .get(event.id) as { id: string } | undefined;
    if (existing) {
      return { duplicate: true };
    }

    db.prepare(
      `insert into webhook_events (id, source, payload, handled_at)
       values (?, 'stripe', ?, ?)`
    ).run(event.id, rawBody, nowSec);

    const obj = event.data?.object ?? {};
    const metadata = (obj.metadata as Record<string, string> | undefined) ?? {};
    const companyId =
      typeof obj.client_reference_id === "string"
        ? obj.client_reference_id
        : metadata.company_id;

    if (event.type === "checkout.session.completed" && companyId) {
      const plan =
        metadata.plan === "business" ? "business" : ("pro" as "pro" | "business");
      const customerId = typeof obj.customer === "string" ? obj.customer : null;
      const subId = typeof obj.subscription === "string" ? obj.subscription : null;
      const amountTotal = typeof obj.amount_total === "number" ? obj.amount_total : 0;

      db.prepare(
        `insert into subscriptions (company_id, stripe_customer_id, stripe_subscription_id, plan, status, cancel_at_period_end, updated_at)
         values (?, ?, ?, ?, 'active', 0, ?)
         on conflict(company_id) do update set
           stripe_customer_id = coalesce(excluded.stripe_customer_id, subscriptions.stripe_customer_id),
           stripe_subscription_id = coalesce(excluded.stripe_subscription_id, subscriptions.stripe_subscription_id),
           plan = excluded.plan,
           status = 'active',
           cancel_at_period_end = 0,
           updated_at = excluded.updated_at`
      ).run(companyId, customerId, subId, plan, nowSec);

      db.prepare("update companies set plan = ?, updated_at = ? where id = ?").run(
        plan,
        nowSec,
        companyId
      );

      if (amountTotal > 0) {
        db.prepare(
          `insert into finance_entries (id, company_id, source, external_id, kind, amount_cents, currency, occurred_at, memo)
           values (?, ?, 'stripe', ?, 'charge', ?, 'USD', ?, 'Subscription checkout')
           on conflict(company_id, source, external_id) do nothing`
        ).run(`fin_${crypto.randomUUID()}`, companyId, event.id, amountTotal, nowSec);
      }
    } else if (event.type === "customer.subscription.updated") {
      const subId = typeof obj.id === "string" ? obj.id : null;
      const statusRaw = typeof obj.status === "string" ? obj.status : "active";
      const status = ["trialing", "active", "past_due", "canceled"].includes(statusRaw)
        ? statusRaw
        : "active";
      const cancelAtEnd = obj.cancel_at_period_end ? 1 : 0;
      const periodEnd =
        typeof obj.current_period_end === "number" ? obj.current_period_end : null;

      if (subId) {
        db.prepare(
          `update subscriptions
              set status = ?,
                  cancel_at_period_end = ?,
                  current_period_end = coalesce(?, current_period_end),
                  updated_at = ?
            where stripe_subscription_id = ?`
        ).run(status, cancelAtEnd, periodEnd, nowSec, subId);
      }
    } else if (event.type === "customer.subscription.deleted") {
      const subId = typeof obj.id === "string" ? obj.id : null;
      if (subId) {
        const sub = db
          .prepare("select company_id as companyId from subscriptions where stripe_subscription_id = ?")
          .get(subId) as { companyId: string } | undefined;
        db.prepare(
          `update subscriptions
              set plan = 'free', status = 'canceled', cancel_at_period_end = 0, updated_at = ?
            where stripe_subscription_id = ?`
        ).run(nowSec, subId);
        if (sub?.companyId) {
          db.prepare("update companies set plan = 'free', updated_at = ? where id = ?").run(
            nowSec,
            sub.companyId
          );
        }
      }
    } else if (event.type === "invoice.payment_failed") {
      const subId = typeof obj.subscription === "string" ? obj.subscription : null;
      if (subId) {
        db.prepare(
          `update subscriptions set status = 'past_due', updated_at = ? where stripe_subscription_id = ?`
        ).run(nowSec, subId);
      }
    }

    return { duplicate: false };
  });

  const out = tx();
  return { ok: true, duplicate: out.duplicate };
}

export async function createStripeCheckoutUrl(params: {
  companyId: string;
  operatorEmail: string;
  plan: "pro" | "business";
  interval: "monthly" | "annual";
  appUrl: string;
}): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  const priceEnvMap: Record<string, string | undefined> = {
    "pro:monthly": process.env.STRIPE_PRICE_PRO_MONTHLY,
    "pro:annual": process.env.STRIPE_PRICE_PRO_ANNUAL,
    "business:monthly": process.env.STRIPE_PRICE_STUDIO_MONTHLY,
    "business:annual": process.env.STRIPE_PRICE_STUDIO_ANNUAL,
  };
  const priceId = priceEnvMap[`${params.plan}:${params.interval}`]?.trim();

  if (!secretKey || !priceId) {
    return {
      ok: false,
      error:
        "Stripe test keys are not configured in .env.local yet. Add STRIPE_SECRET_KEY and price IDs to enable live checkout.",
    };
  }

  const body = new URLSearchParams({
    mode: "subscription",
    customer_email: params.operatorEmail,
    client_reference_id: params.companyId,
    success_url: `${params.appUrl}/finance?checkout=success`,
    cancel_url: `${params.appUrl}/pricing?checkout=cancelled`,
    "line_items[0][price]": priceId,
    "line_items[0][quantity]": "1",
    "metadata[company_id]": params.companyId,
    "metadata[plan]": params.plan,
  });

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });
  const data = (await res.json()) as { url?: string; error?: { message?: string } };
  if (!res.ok || !data.url) {
    return { ok: false, error: data.error?.message ?? "Stripe checkout session failed." };
  }
  return { ok: true, url: data.url };
}

export function cancelCompanySubscriptionOneClick(companyId: string): void {
  const db = getDb();
  db.prepare(
    `insert into subscriptions (company_id, plan, status, cancel_at_period_end, updated_at)
     values (?, 'free', 'canceled', 1, unixepoch())
     on conflict(company_id) do update set
       status = 'canceled',
       plan = 'free',
       cancel_at_period_end = 1,
       updated_at = unixepoch()`
  ).run(companyId);
  db.prepare("update companies set plan = 'free', updated_at = unixepoch() where id = ?").run(
    companyId
  );
}
