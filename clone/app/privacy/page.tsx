import { BRAND } from "@/lib/brand";
import { AppHeader } from "@/components/ui/AppHeader";
import { TextLink } from "@/components/ui/TextLink";

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <AppHeader brandHref="/welcome" />
      <main id="main" className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12 md:px-10">
        <h1 className="text-xl font-semibold text-text">Privacy Policy</h1>
        <p className="text-sm text-muted">Effective date: November 19, 2026</p>

        <section className="flex flex-col gap-2 text-sm text-text">
          <h2 className="text-base font-semibold">1. Data you own</h2>
          <p className="text-muted">
            {BRAND.name} stores your operator account, workspace deals, inbox metadata, tasks, finance ledger entries, and knowledge notes solely to provide your workspace. You can export your complete dataset as JSON or CSV from Settings at any time.
          </p>
        </section>

        <section className="flex flex-col gap-2 text-sm text-text">
          <h2 className="text-base font-semibold">2. Sub-processors</h2>
          <ul className="list-disc space-y-1 pl-5 text-muted">
            <li>
              <strong>Hosting & SQLite volume storage:</strong> Your selected deployment host (local self-hosted server, Fly.io, or Render).
            </li>
            <li>
              <strong>Stripe, Inc.:</strong> Payment processing, subscription billing, and signed billing webhooks (when enabled).
            </li>
            <li>
              <strong>Resend, Inc.:</strong> Transactional sign-in links, password reset emails, and workspace digests (when enabled).
            </li>
            <li>
              <strong>Google LLC:</strong> Optional OpenID Connect authentication (`openid`, `email`, `profile`) when Google Sign-In is configured.
            </li>
          </ul>
        </section>

        <section className="flex flex-col gap-2 text-sm text-text">
          <h2 className="text-base font-semibold">3. Cookies & security</h2>
          <p className="text-muted">
            We set one strictly necessary `HttpOnly` session cookie (`ws_session`) hashed with SHA-256 at rest, and one local browser preference (`{BRAND.themeStorageKey}`) for dark/light theme selection. No third-party ad trackers are loaded.
          </p>
        </section>

        <section className="flex flex-col gap-2 text-sm text-text">
          <h2 className="text-base font-semibold">4. Account deletion</h2>
          <p className="text-muted">
            Clicking <strong>Permanently delete account</strong> in Settings immediately cascades deletion across your operator profile, sessions, and company workspace records. Contact {BRAND.supportEmail} for privacy inquiries.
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
