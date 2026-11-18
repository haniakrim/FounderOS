import { BRAND } from "@/lib/brand";
import { AppHeader } from "@/components/ui/AppHeader";
import { TextLink } from "@/components/ui/TextLink";

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <AppHeader brandHref="/welcome" />
      <main id="main" className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12 md:px-10">
        <h1 className="text-xl font-semibold text-text">Terms of Service</h1>
        <p className="text-sm text-muted">Effective date: November 19, 2026</p>

        <section className="flex flex-col gap-2 text-sm text-text">
          <h2 className="text-base font-semibold">1. Workspace operation & agent approvals</h2>
          <p className="text-muted">
            You retain full ownership of all records stored in your {BRAND.name} workspace. You are responsible for reviewing actions queued at the approval gate before approving external communications or financial updates.
          </p>
        </section>

        <section className="flex flex-col gap-2 text-sm text-text">
          <h2 className="text-base font-semibold">2. Flat billing & one-click cancellation</h2>
          <p className="text-muted">
            Paid plans are billed flat per workspace on a monthly or annual cycle through Stripe. You may cancel at any time in one click from Finance & Billing with no cancellation penalties.
          </p>
        </section>

        <section className="flex flex-col gap-2 text-sm text-text">
          <h2 className="text-base font-semibold">3. API keys & third-party services</h2>
          <p className="text-muted">
            Integrations connect solely through official public APIs using credentials you authorize. Never upload unlawful content or credentials you do not have permission to use.
          </p>
        </section>

        <div>
          <TextLink href="/welcome" variant="standalone">
            Return to {BRAND.name}
          </TextLink>
        </div>
      </main>
    </div>
  );
}
