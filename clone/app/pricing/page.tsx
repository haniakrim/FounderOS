"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { AppHeader } from "@/components/ui/AppHeader";
import { Button } from "@/components/ui/Button";
import { TextLink } from "@/components/ui/TextLink";
import IntakeForm from "@/components/ui/IntakeForm";
import FaqSection from "@/components/ui/FaqSection";

const TIERS = [
  {
    key: "free" as const,
    name: "Solo",
    monthly: "$0",
    annual: "$0",
    who: "Solo founders organizing deals, tasks, and dry-run agents",
    features: [
      "1 operator, full client funnel & task board",
      "3 starter agents with dry-run & approval gates",
      "Knowledge core & Command+K quick capture",
      "Unlimited JSON & relational CSV exports",
    ],
  },
  {
    key: "pro" as const,
    name: "Operator",
    monthly: "$29/mo",
    annual: "$290/yr (2 months free)",
    who: "1–5 person companies running live inbox & Stripe workflows",
    features: [
      "Up to 5 operators flat — zero per-seat surcharges",
      "Unlimited custom agents & task lanes",
      "IMAP, Slack, Stripe, PayPal & Notion connectors",
      "One-click self-serve cancellation & renewal reminders",
    ],
  },
  {
    key: "business" as const,
    name: "Studio",
    monthly: "$79/mo",
    annual: "$790/yr (2 months free)",
    who: "Micro-agencies managing multiple campaigns & sponsor deals",
    features: [
      "Up to 15 operators flat",
      "Content Lab, AdPilot & brand-deal pipeline",
      "White-label workspace identity",
      "Priority email support from a human engineer",
    ],
  },
];

export default function PricingPage() {
  const [interval, setInterval] = useState<"monthly" | "annual">("monthly");
  const [notice, setNotice] = useState<string | null>(null);
  const [loadingTier, setLoadingTier] = useState<string | null>(null);

  async function startCheckout(plan: "pro" | "business") {
    setLoadingTier(plan);
    setNotice(null);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, interval }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setNotice(
          data.error ??
            "Sign in first or configure Stripe test keys in .env.local to open Stripe Checkout."
        );
        setLoadingTier(null);
        return;
      }
      window.location.href = data.url;
    } catch {
      setNotice("Could not reach billing endpoint.");
      setLoadingTier(null);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <AppHeader
        brandHref="/welcome"
        actions={
          <div className="flex items-center gap-3">
            <TextLink href="/welcome" variant="inline">
              Overview
            </TextLink>
            <TextLink href="/login" variant="standalone">
              Sign in
            </TextLink>
          </div>
        }
      />

      <main id="main" className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-10 px-4 py-12 md:px-10">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-xl font-semibold text-text">
              Flat workspace pricing — never per seat
            </h1>
            <p className="mt-1 text-sm text-muted">
              Every plan includes full JSON/CSV data export, human approval gates, and one-click cancellation.
            </p>
          </div>
          <div className="flex gap-2" role="group" aria-label="Billing interval">
            <Button
              type="button"
              variant={interval === "monthly" ? "primary" : "quiet"}
              size="sm"
              onClick={() => setInterval("monthly")}
            >
              Monthly
            </Button>
            <Button
              type="button"
              variant={interval === "annual" ? "primary" : "quiet"}
              size="sm"
              onClick={() => setInterval("annual")}
            >
              Annual (2 months free)
            </Button>
          </div>
        </div>

        {notice && (
          <div role="status" className="rounded-md border border-border bg-surface p-4 text-sm text-text">
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {TIERS.map((tier) => (
            <section
              key={tier.key}
              aria-labelledby={`tier-${tier.key}`}
              className="flex flex-col gap-5 rounded-lg border border-border bg-surface p-6 shadow-card"
            >
              <div>
                <h2 id={`tier-${tier.key}`} className="text-lg font-semibold text-text">
                  {tier.name}
                </h2>
                <p className="mt-1 text-xs text-muted">{tier.who}</p>
              </div>
              <p className="text-xl font-bold text-text">
                {interval === "monthly" ? tier.monthly : tier.annual}
              </p>
              <ul className="flex flex-col gap-2 text-sm text-text">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-2">
                {tier.key === "free" ? (
                  <a
                    href="/signup"
                    className="inline-flex h-10 w-full items-center justify-center rounded-pill border border-border bg-bg px-4 text-sm font-semibold text-text hover:border-border-input focus-ring"
                  >
                    Start free
                  </a>
                ) : (
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    className="w-full"
                    loading={loadingTier === tier.key}
                    onClick={() => startCheckout(tier.key)}
                  >
                    Choose {tier.name}
                  </Button>
                )}
              </div>
            </section>
          ))}
        </div>

        <section
          id="ways-in"
          aria-labelledby="ways-in-heading"
          className="flex flex-col gap-4"
        >
          <h2 id="ways-in-heading" className="text-lg font-semibold text-text">
            Two ways to start
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <a
              href="/signup"
              className="focus-ring flex flex-col gap-2 rounded-lg border border-border bg-surface p-6 shadow-card transition-colors hover:border-border-input"
            >
              <span className="text-base font-semibold text-text">Start free</span>
              <span className="text-sm text-muted">
                One operator, full funnel &amp; tasks on the Solo plan.
              </span>
            </a>
            <a
              href="#dfy-intake"
              className="focus-ring flex flex-col gap-2 rounded-lg border border-border bg-surface p-6 shadow-card transition-colors hover:border-border-input"
            >
              <span className="text-base font-semibold text-text">
                Bring in an onboarding engineer
              </span>
              <span className="text-sm text-muted">
                A configured workspace, built with you on the build-out call.
              </span>
            </a>
          </div>
        </section>

        <section
          id="dfy-intake"
          aria-labelledby="dfy-heading"
          className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <div>
            <h2 id="dfy-heading" className="text-lg font-semibold text-text">
              Done with you, not done for you? A Match &amp; Co. build-out.
            </h2>
            <p className="mt-1 text-sm text-muted">
              Want the workspace running before the month does? We set it up with you on a call,
              then hand you the keys.
            </p>
          </div>
          <div className="flex flex-col gap-5 md:flex-row">
            <div className="flex flex-col gap-3 md:max-w-md">
              <p className="text-xl font-bold text-text">$5,800 one-time</p>
              <ul className="flex flex-col gap-2 text-sm text-text">
                <li className="flex items-start gap-2">
                  <Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                  <span>Your first month on the Studio plan included</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                  <span>
                    Your whole workspace configured with you — funnel, inbox channels, knowledge
                    core, starter agents
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                  <span>A dedicated onboarding engineer from kickoff until handover</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                  <span>From month two, the Studio plan applies as normal</span>
                </li>
              </ul>
              <p className="text-xs text-muted">
                Nothing is charged here. A build-out starts with a call; your plan fee only starts
                next month.
              </p>
            </div>
            <div className="flex-1">
              <IntakeForm />
            </div>
          </div>
        </section>

        <FaqSection />
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-muted">
        {BRAND.name} · <TextLink href="/privacy">Privacy Policy</TextLink> ·{" "}
        <TextLink href="/terms">Terms of Service</TextLink>
      </footer>
    </div>
  );
}
