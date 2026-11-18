import { createDealAction, moveDealStageAction } from "@/lib/actions";
import { listCompanyDeals, type Deal } from "@/lib/data";
import { requireWorkspaceSession } from "@/lib/server-session";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";

const STAGES: Array<{ key: Deal["stage"]; label: string }> = [
  { key: "lead", label: "Lead" },
  { key: "qualified", label: "Qualified" },
  { key: "proposal", label: "Proposal" },
  { key: "client", label: "Active client" },
  { key: "lost", label: "Closed / lost" },
];

function formatMoney(cents: number): string {
  return `$${(cents / 100).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

export default function DealsPage() {
  const session = requireWorkspaceSession("/deals");
  const deals = listCompanyDeals(session);

  return (
    <WorkspaceShell
      session={session}
      currentPath="/deals"
      title="Client funnel"
      subtitle="Track leads from first reply through signed proposal without 5-seat CRM bloat."
      actions={
        <a
          href="/api/export?format=csv&table=deals"
          className="inline-flex h-8 items-center rounded-pill border border-border bg-surface px-3 text-xs font-semibold text-text hover:border-border-input focus-ring"
        >
          Export deals CSV
        </a>
      }
    >
      <div className="flex flex-col gap-8">
        <section
          aria-labelledby="new-deal-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="new-deal-heading" className="text-base font-semibold text-text">
            Add deal
          </h2>
          <form
            action={createDealAction}
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
          >
            <Input
              id="deal-name"
              name="name"
              type="text"
              label="Deal or client"
              required
              placeholder="Summit Labs Retainer"
            />
            <Input
              id="deal-email"
              name="contactEmail"
              type="email"
              label="Contact email"
              placeholder="founder@summit.example"
            />
            <Input
              id="deal-value"
              name="valueDollars"
              type="number"
              label="Value (USD)"
              placeholder="3500"
              min={0}
            />
            <div className="flex flex-col gap-1">
              <label htmlFor="deal-stage" className="text-sm font-medium text-text">
                Initial stage
              </label>
              <select
                id="deal-stage"
                name="stage"
                defaultValue="lead"
                className="h-10 rounded-md border border-border-input bg-bg px-3 text-sm text-text focus-ring"
              >
                {STAGES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <Button type="submit" variant="primary" size="md" className="w-full">
                Save deal
              </Button>
            </div>
          </form>
        </section>

        {deals.length === 0 ? (
          <div className="rounded-lg border border-border bg-surface p-6 shadow-card">
            <EmptyState
              title="No deals in your funnel yet"
              hint="Add your first lead above or press Command+K from anywhere."
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
            {STAGES.map((stage) => {
              const stageDeals = deals.filter((d) => d.stage === stage.key);
              return (
                <section
                  key={stage.key}
                  aria-label={stage.label}
                  className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-card"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-text">{stage.label}</h3>
                    <StatusBadge variant="neutral" label={String(stageDeals.length)} />
                  </div>
                  {stageDeals.length === 0 ? (
                    <p className="py-4 text-xs text-muted">No deals in {stage.label.toLowerCase()}.</p>
                  ) : (
                    stageDeals.map((deal) => (
                      <article
                        key={deal.id}
                        className="flex flex-col gap-2 rounded-md border border-border bg-bg p-3"
                      >
                        <p className="text-sm font-semibold text-text">{deal.name}</p>
                        <p className="text-xs font-medium text-accent">
                          {formatMoney(deal.valueCents)}
                        </p>
                        {deal.contactEmail && (
                          <p className="truncate text-xs text-muted">{deal.contactEmail}</p>
                        )}
                        {deal.notes && <p className="text-xs text-muted">{deal.notes}</p>}
                        <div className="flex flex-wrap gap-1 pt-1">
                          {STAGES.filter((s) => s.key !== deal.stage).map((target) => (
                            <form key={target.key} action={moveDealStageAction}>
                              <input type="hidden" name="dealId" value={deal.id} />
                              <input type="hidden" name="stage" value={target.key} />
                              <button
                                type="submit"
                                className="rounded-pill border border-border px-2 py-0.5 text-xs text-muted hover:border-border-input hover:text-text focus-ring"
                              >
                                → {target.label}
                              </button>
                            </form>
                          ))}
                        </div>
                      </article>
                    ))
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
