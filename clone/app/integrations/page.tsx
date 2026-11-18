import { listCompanyIntegrations } from "@/lib/data";
import { requireWorkspaceSession } from "@/lib/server-session";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";

const CONNECTOR_META: Record<string, { title: string; envVars: string; summary: string }> = {
  imap: {
    title: "IMAP / SMTP Mailbox",
    envVars: "IMAP_HOST, IMAP_USER, IMAP_PASS",
    summary: "Pulls inbound email threads into the unified inbox with message-id deduplication.",
  },
  slack: {
    title: "Slack Workspace",
    envVars: "SLACK_BOT_TOKEN",
    summary: "Reads designated client channels via the official Slack Web API.",
  },
  stripe: {
    title: "Stripe Billing & Ledger",
    envVars: "STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET",
    summary: "Verifies signed webhooks and records charges, refunds, and subscription changes.",
  },
  paypal: {
    title: "PayPal Reporting",
    envVars: "PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET",
    summary: "Syncs read-only payout and transaction records into Finance.",
  },
  notion: {
    title: "Notion Docs",
    envVars: "NOTION_API_KEY",
    summary: "Imports selected wiki pages into your Knowledge Core.",
  },
  resend: {
    title: "Resend Transactional Email",
    envVars: "RESEND_API_KEY, EMAIL_FROM",
    summary: "Delivers single-use sign-in links, password resets, and operator digests.",
  },
};

export default function IntegrationsPage() {
  const session = requireWorkspaceSession("/integrations");
  const integrations = listCompanyIntegrations(session);

  return (
    <WorkspaceShell
      session={session}
      currentPath="/integrations"
      title="Integrations"
      subtitle="Official APIs only, using your own keys in .env.local. Unconfigured connectors stay marked honestly."
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {integrations.map((item) => {
          const meta = CONNECTOR_META[item.key] ?? {
            title: item.key.toUpperCase(),
            envVars: `${item.key.toUpperCase()}_API_KEY`,
            summary: "Official API connector.",
          };
          return (
            <article
              key={item.id}
              className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-6 shadow-card"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-base font-semibold text-text">{meta.title}</h2>
                <StatusBadge
                  variant={item.envConfigured ? "running" : "neutral"}
                  label={item.envConfigured ? "Connected" : "Not configured"}
                />
              </div>
              <p className="text-sm text-muted">{meta.summary}</p>
              <p className="mt-auto rounded-md border border-border bg-bg px-3 py-2 font-mono text-xs text-muted">
                Env: {meta.envVars}
              </p>
            </article>
          );
        })}
      </div>
    </WorkspaceShell>
  );
}
