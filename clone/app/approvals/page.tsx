import { approveRunAction, cancelRunAction } from "@/lib/actions";
import { listCompanyRuns } from "@/lib/data";
import { getCompanyLimits, saveLimitsAction } from "@/lib/governance";
import { requireWorkspaceSession } from "@/lib/server-session";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";

export default function ApprovalsPage() {
  const session = requireWorkspaceSession("/approvals");
  const runs = listCompanyRuns(session, 50);
  const limits = getCompanyLimits(session);

  const pending = runs.filter((r) => r.status === "awaiting_approval");
  const decided = runs.filter((r) => r.requiresApproval && r.status !== "awaiting_approval");

  return (
    <WorkspaceShell
      session={session}
      currentPath="/approvals"
      title="Approvals & run limits"
      subtitle="Hold outbound agent actions until an owner or admin approves them, and enforce dollar caps per run and per day."
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <section
            aria-labelledby="needs-approval-heading"
            className="rounded-lg border border-border bg-surface p-6 shadow-card"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="needs-approval-heading" className="text-lg font-semibold text-text">
                Waiting for approval ({pending.length})
              </h2>
              <StatusBadge
                variant={pending.length > 0 ? "pending" : "neutral"}
                label={pending.length > 0 ? `${pending.length} waiting` : "Queue clear"}
              />
            </div>

            {pending.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="Nothing waiting for a decision"
                  hint="Runs in review mode pause here before any external action leaves your workspace."
                />
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase text-muted">
                      <th className="pb-2 pr-4">Agent</th>
                      <th className="pb-2 pr-4">Reason</th>
                      <th className="pb-2">Decision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {pending.map((run) => (
                      <tr key={run.id}>
                        <td className="py-3 pr-4 font-medium text-text">
                          {run.agentName || run.agentId}
                        </td>
                        <td className="py-3 pr-4 text-muted">Review gate enabled</td>
                        <td className="py-3">
                          <div className="flex gap-2">
                            <form action={approveRunAction}>
                              <input type="hidden" name="runId" value={run.id} />
                              <Button type="submit" variant="primary" size="sm">
                                Approve
                              </Button>
                            </form>
                            <form action={cancelRunAction}>
                              <input type="hidden" name="runId" value={run.id} />
                              <Button type="submit" variant="quiet" size="sm">
                                Reject
                              </Button>
                            </form>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section
            aria-labelledby="decided-heading"
            className="rounded-lg border border-border bg-surface p-6 shadow-card"
          >
            <h2 id="decided-heading" className="text-lg font-semibold text-text">
              Previously decided ({decided.length})
            </h2>
            {decided.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No completed approval decisions yet.</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-2">
                {decided.map((run) => (
                  <li
                    key={run.id}
                    className="flex items-center justify-between rounded-md border border-border bg-bg p-3 text-sm"
                  >
                    <span className="font-medium text-text">{run.agentName || run.agentId}</span>
                    <StatusBadge
                      variant={run.status === "succeeded" ? "running" : "neutral"}
                      label={run.status}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section
          aria-labelledby="limits-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="limits-heading" className="text-lg font-semibold text-text">
            Spending & action guardrails
          </h2>
          <p className="mt-1 text-xs text-muted">
            Runs exceeding your dollar ceiling or step budget halt automatically.
          </p>
          <form action={saveLimitsAction} className="mt-4 flex flex-col gap-4">
            <Input
              id="limit-per-run"
              name="perRunDollars"
              type="number"
              label="Max spend per run (USD)"
              defaultValue={String(Math.round(limits.perRunLimitCents / 100))}
              min={1}
            />
            <Input
              id="limit-daily"
              name="dailyDollars"
              type="number"
              label="Max spend per agent per day (USD)"
              defaultValue={String(Math.round(limits.dailyAgentCapCents / 100))}
              min={1}
            />
            <Input
              id="limit-monthly"
              name="monthlyDollars"
              type="number"
              label="Company monthly AI budget (USD)"
              defaultValue={String(Math.round(limits.monthlyBudgetCents / 100))}
              min={5}
            />
            <label className="flex items-center gap-2 text-sm text-text">
              <input
                type="checkbox"
                name="allowExternalWrites"
                defaultChecked={limits.allowExternalWrites}
                className="h-4 w-4 rounded-sm accent-[var(--color-accent)]"
              />
              <span>Allow approved external writes</span>
            </label>
            <label className="flex items-center gap-2 text-sm text-text">
              <input
                type="checkbox"
                name="allowScheduledRuns"
                defaultChecked={limits.allowScheduledRuns}
                className="h-4 w-4 rounded-sm accent-[var(--color-accent)]"
              />
              <span>Enable scheduled workflows</span>
            </label>
            <Button type="submit" variant="primary" size="md">
              Save guardrails
            </Button>
          </form>
        </section>
      </div>
    </WorkspaceShell>
  );
}
