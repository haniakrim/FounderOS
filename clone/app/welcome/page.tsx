import { Check, ShieldCheck, Download, Command } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { AppHeader } from "@/components/ui/AppHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TextLink } from "@/components/ui/TextLink";

const FIX_FEATURES = [
  {
    icon: ShieldCheck,
    title: "Draft-first agents with one-click approval",
    body: "Agents triage threads, check stale deals, and prepare replies — then pause at an approval gate with a hard step ceiling so nothing is sent or billed behind your back.",
  },
  {
    icon: Download,
    title: "One-click JSON & relational CSV export",
    body: "Download your entire workspace or individual tables with preserved lane and channel names at any moment. Your SQLite database and exports stay yours.",
  },
  {
    icon: Command,
    title: "Command+K quick capture from any screen",
    body: "Log a client deal, queue a task, or save an operating rule in two keystrokes without digging through nested workspace menus.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Name your workspace in 30 seconds",
    detail: "Verify your email or set a password — starter lanes, safety gates, and your SQLite ledger initialize immediately.",
  },
  {
    step: "02",
    title: "Write your rules in the Knowledge Core",
    detail: "Store your pricing floors, SLA promises, and communication policies so every agent run follows your house rules.",
  },
  {
    step: "03",
    title: "Review, approve, and ship",
    detail: "Trigger dry runs or live runs across inbox, pipeline, and tasks — and approve outbound actions in one click.",
  },
];

const FAQS = [
  {
    q: "Will agents ever email a client or charge a card without my say-so?",
    a: "No. Agents default to review mode: runs pause at awaiting_approval and halt at your step cap until you click Approve.",
  },
  {
    q: "Do prices jump if I invite a co-founder or contractor?",
    a: "Never. Plans are flat per company workspace — there are no 5-seat minimums or surprise per-seat multipliers.",
  },
  {
    q: "Can I export everything or run Match & Co. on my own server?",
    a: "Yes. Every screen exports clean relational CSVs, Settings downloads a full JSON archive in one click, and the stack runs on a single Node + SQLite process.",
  },
  {
    q: "How does cancellation work?",
    a: "One click inside Finance & Billing. No support chat, no retention maze.",
  },
];

export default function WelcomeLandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <AppHeader
        brandHref="/welcome"
        actions={
          <div className="flex items-center gap-3">
            <TextLink href="/pricing" variant="inline">
              Pricing
            </TextLink>
            <a
              href="/login"
              className="inline-flex h-10 items-center rounded-pill border border-border bg-surface px-4 text-sm font-semibold text-text hover:border-border-input focus-ring"
            >
              Sign in
            </a>
            <a
              href="/signup"
              className="inline-flex h-10 items-center rounded-pill bg-accent px-4 text-sm font-semibold text-on-accent hover:brightness-105 focus-ring"
            >
              Start free
            </a>
          </div>
        }
      />

      <main id="main" className="mx-auto flex w-full max-w-[1200px] flex-col gap-20 px-4 py-12 md:px-10 md:py-16">
        <section aria-labelledby="hero-heading" className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="flex flex-col gap-6 lg:col-span-7">
            <div>
              <StatusBadge variant="running" label="Approval-gated operations" />
            </div>
            <h1 id="hero-heading" className="text-display font-bold tracking-tight text-text">
              Run your company with agents that draft the work and wait for your green light.
            </h1>
            <p className="max-w-2xl text-base text-muted">
              {BRAND.name} brings client pipeline, unified inbox, task lanes, finance, and step-capped agents into one calm workspace — without 5-seat CRM traps or runaway API bills.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="/signup"
                className="inline-flex h-12 items-center rounded-pill bg-accent px-6 text-sm font-semibold text-on-accent hover:brightness-105 focus-ring"
              >
                Create your workspace
              </a>
              <a
                href="/pricing"
                className="inline-flex h-12 items-center rounded-pill border border-border bg-surface px-6 text-sm font-semibold text-text hover:border-border-input focus-ring"
              >
                See flat workspace pricing
              </a>
            </div>
          </div>

          <div
            aria-label="Product workspace preview"
            className="rounded-lg border border-border bg-surface p-6 shadow-card lg:col-span-5"
          >
            <div className="flex items-center justify-between border-b border-border pb-4">
              <span className="text-sm font-semibold text-text">Northwind Studio · Overview</span>
              <StatusBadge variant="pending" label="1 awaiting approval" />
            </div>
            <div className="mt-4 flex flex-col gap-3">
              <div className="rounded-md border border-border bg-bg p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-text">Inbox triage</span>
                  <span className="text-xs text-muted">3 / 10 steps used</span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Matched 2 unread threads to active proposals and staged reply drafts for review.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-md border border-border bg-bg p-3">
                  <p className="text-xs text-muted">Active pipeline</p>
                  <p className="mt-1 text-base font-semibold text-text">$10,500</p>
                </div>
                <div className="rounded-md border border-border bg-bg p-3">
                  <p className="text-xs text-muted">Connector state</p>
                  <p className="mt-1 text-base font-semibold text-accent">Verified</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="problem-heading" className="rounded-lg border border-border bg-surface p-8 shadow-card">
          <h2 id="problem-heading" className="text-xl font-semibold text-text">
            Why small companies outgrow spreadsheets — and bounce off bloated suites
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-md border border-border bg-bg p-5">
              <h3 className="text-base font-semibold text-text">
                Seat bundles and hidden token bills punish lean teams
              </h3>
              <p className="mt-2 text-sm text-muted">
                Traditional CRMs lock two-person companies into five-seat minimums and multi-year renewals, while autonomous agent stacks burn through uncapped API loops behind the scenes.
              </p>
            </div>
            <div className="rounded-md border border-border bg-bg p-5">
              <h3 className="text-base font-semibold text-text">
                Unchecked automation risks client trust
              </h3>
              <p className="mt-2 text-sm text-muted">
                Founders want help sorting mail and prepping follow-ups, not unreviewed messages sent to paying clients or silent sync drops disguised as green status lights.
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="how-heading" className="flex flex-col gap-6">
          <h2 id="how-heading" className="text-xl font-semibold text-text">
            How {BRAND.name} works
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.step} className="rounded-lg border border-border bg-surface p-6 shadow-card">
                <span className="font-mono text-xs font-semibold text-accent">STEP {s.step}</span>
                <h3 className="mt-2 text-base font-semibold text-text">{s.title}</h3>
                <p className="mt-2 text-sm text-muted">{s.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="features-heading" className="flex flex-col gap-6">
          <h2 id="features-heading" className="text-xl font-semibold text-text">
            Built around operator control, not lock-in
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {FIX_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <article
                  key={feat.title}
                  className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-6 shadow-card"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-pill bg-bg text-accent">
                    <Icon size={20} aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-text">{feat.title}</h3>
                  <p className="text-sm text-muted">{feat.body}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="pricing-preview-heading" className="flex flex-col gap-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="pricing-preview-heading" className="text-xl font-semibold text-text">
              Simple flat-rate workspace pricing
            </h2>
            <TextLink href="/pricing" variant="standalone">
              Full plan details
            </TextLink>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                name: "Solo",
                price: "$0",
                cadence: "forever",
                who: "For solo builders validating their first clients",
                perks: ["1 workspace, unlimited deals & tasks", "3 step-capped agents with dry-run mode", "Full JSON & CSV data export"],
              },
              {
                name: "Operator",
                price: "$29",
                cadence: "per month flat ($290/yr)",
                who: "For 1–5 person companies running daily client ops",
                perks: ["Up to 5 team members included — no per-seat fee", "Custom agents + approval queue", "IMAP, Slack, Stripe & PayPal connectors"],
              },
              {
                name: "Studio",
                price: "$79",
                cadence: "per month flat ($790/yr)",
                who: "For agencies managing high-volume pipelines & campaigns",
                perks: ["Up to 15 team members flat", "Priority webhook & inbox sync", "White-label workspace naming & audit exports"],
              },
            ].map((tier) => (
              <div
                key={tier.name}
                className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-6 shadow-card"
              >
                <div>
                  <h3 className="text-lg font-semibold text-text">{tier.name}</h3>
                  <p className="mt-1 text-xs text-muted">{tier.who}</p>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl font-bold text-text">{tier.price}</span>
                  <span className="text-xs text-muted">{tier.cadence}</span>
                </div>
                <ul className="flex flex-col gap-2 text-sm text-text">
                  {tier.perks.map((p) => (
                    <li key={p} className="flex items-start gap-2">
                      <Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="faq-heading" className="flex flex-col gap-6">
          <h2 id="faq-heading" className="text-xl font-semibold text-text">
            Frequently asked questions
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {FAQS.map((item) => (
              <div key={item.q} className="rounded-lg border border-border bg-surface p-6 shadow-card">
                <h3 className="text-base font-semibold text-text">{item.q}</h3>
                <p className="mt-2 text-sm text-muted">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="cta-heading"
          className="flex flex-col items-center gap-4 rounded-lg border border-border bg-surface p-10 text-center shadow-card"
        >
          <h2 id="cta-heading" className="text-xl font-semibold text-text">
            Ready for a workspace you actually steer?
          </h2>
          <p className="max-w-lg text-sm text-muted">
            Start on the free Solo plan in under a minute. Export everything anytime, cancel paid plans in one click.
          </p>
          <a
            href="/signup"
            className="inline-flex h-12 items-center rounded-pill bg-accent px-6 text-sm font-semibold text-on-accent hover:brightness-105 focus-ring"
          >
            Create your {BRAND.name} workspace
          </a>
        </section>
      </main>

      <footer className="border-t border-border py-8 text-center text-xs text-muted">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 md:px-10">
          <span>
            {BRAND.name} · {BRAND.tagline}
          </span>
          <div className="flex gap-4">
            <TextLink href="/pricing" variant="inline">
              Pricing
            </TextLink>
            <TextLink href="/privacy" variant="inline">
              Privacy Policy
            </TextLink>
            <TextLink href="/terms" variant="inline">
              Terms of Service
            </TextLink>
          </div>
        </div>
      </footer>
    </div>
  );
}
