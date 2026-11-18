import {
  cancelSubscriptionAction,
  createFinanceEntryAction,
} from "@/lib/actions";
import {
  getCompanySubscription,
  listCompanyFinanceEntries,
} from "@/lib/data";
import { requireWorkspaceSession } from "@/lib/server-session";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TextLink } from "@/components/ui/TextLink";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";

function formatSignedDollars(cents: number): string {
  const sign = cents < 0 ? "-" : "+";
  const abs = Math.abs(cents) / 100;
  return `${sign}$${abs.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function FinancePage() {
  const session = requireWorkspaceSession("/finance");
  const entries = listCompanyFinanceEntries(session);
  const sub = getCompanySubscription(session);

  const grossIn = entries
    .filter((e) => e.amountCents > 0)
    .reduce((sum, e) => sum + e.amountCents, 0);
  const totalOut = entries
    .filter((e) => e.amountCents < 0)
    .reduce((sum, e) => sum + Math.abs(e.amountCents), 0);
  const net = grossIn - totalOut;

  return (
    <WorkspaceShell
      session={session}
      currentPath="/finance"
      title="Finance & billing"
      subtitle="Deduplicated revenue ledger from Stripe, PayPal, and manual entries — plus transparent plan control."
      actions={
        <a
          href="/api/export?format=csv&table=finance"
          className="inline-flex h-8 items-center rounded-pill border border-border bg-surface px-3 text-xs font-semibold text-text hover:border-border-input focus-ring"
        >
          Export ledger CSV
        </a>
      }
    >
      <div className="flex flex-col gap-8">
        <section aria-label="Cash summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-surface p-5 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Gross inflows</p>
            <p className="mt-2 text-xl font-semibold text-success">
              ${(grossIn / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface p-5 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Fees & refunds</p>
            <p className="mt-2 text-xl font-semibold text-text">
              ${(totalOut / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface p-5 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Net recorded</p>
            <p className="mt-2 text-xl font-semibold text-text">
              ${(net / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </p>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <section
            aria-labelledby="ledger-heading"
            className="rounded-lg border border-border bg-surface p-6 shadow-card lg:col-span-2"
          >
            <h2 id="ledger-heading" className="text-lg font-semibold text-text">
              Ledger entries
            </h2>
            {entries.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No ledger entries yet"
                  hint="Connect Stripe webhooks or record an entry on the right."
                />
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase text-muted">
                      <th className="pb-2 pr-4">Memo</th>
                      <th className="pb-2 pr-4">Source</th>
                      <th className="pb-2 pr-4">Type</th>
                      <th className="pb-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {entries.map((entry) => (
                      <tr key={entry.id}>
                        <td className="py-3 pr-4 font-medium text-text">
                          {entry.memo || "Ledger entry"}
                        </td>
                        <td className="py-3 pr-4 uppercase text-xs text-muted">{entry.source}</td>
                        <td className="py-3 pr-4 text-muted">{entry.kind}</td>
                        <td
                          className={`py-3 text-right font-mono text-sm ${
                            entry.amountCents < 0 ? "text-danger" : "text-success"
                          }`}
                        >
                          {formatSignedDollars(entry.amountCents)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="flex flex-col gap-6">
            <section
              aria-labelledby="plan-heading"
              className="rounded-lg border border-border bg-surface p-6 shadow-card"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 id="plan-heading" className="text-base font-semibold text-text">
                  Workspace plan
                </h2>
                <StatusBadge
                  variant={sub.status === "past_due" ? "error" : "neutral"}
                  label={`${sub.plan.toUpperCase()} · ${sub.status}`}
                />
              </div>
              <p className="mt-2 text-xs text-muted">
                Flat workspace pricing with zero per-seat jumps. Stripe connector:{" "}
                <strong>{sub.stripeConfigured ? "Configured" : "Not configured"}</strong>.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <TextLink href="/pricing" variant="standalone">
                  Compare flat plans
                </TextLink>
                {sub.plan !== "free" && (
                  <form action={cancelSubscriptionAction}>
                    <Button type="submit" variant="quiet" size="sm">
                      One-click cancel plan
                    </Button>
                  </form>
                )}
              </div>
            </section>

            <section
              aria-labelledby="manual-entry-heading"
              className="rounded-lg border border-border bg-surface p-6 shadow-card"
            >
              <h2 id="manual-entry-heading" className="text-base font-semibold text-text">
                Record ledger entry
              </h2>
              <form action={createFinanceEntryAction} className="mt-4 flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="fin-kind" className="text-sm font-medium text-text">
                    Entry type
                  </label>
                  <select
                    id="fin-kind"
                    name="kind"
                    defaultValue="charge"
                    className="h-10 rounded-md border border-border-input bg-bg px-3 text-sm text-text focus-ring"
                  >
                    <option value="charge">Client payment (+)</option>
                    <option value="payout">Payout (+)</option>
                    <option value="fee">Expense / fee (-)</option>
                    <option value="refund">Refund (-)</option>
                  </select>
                </div>
                <Input
                  id="fin-amount"
                  name="amountDollars"
                  type="number"
                  label="Amount (USD)"
                  required
                  placeholder="1200"
                />
                <Input
                  id="fin-memo"
                  name="memo"
                  type="text"
                  label="Memo"
                  placeholder="Advisory milestone #2"
                />
                <Button type="submit" variant="primary" size="md">
                  Record entry
                </Button>
              </form>
            </section>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
