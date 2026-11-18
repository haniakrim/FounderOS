import {
  approveRunAction,
  cancelRunAction,
  createAgentAction,
  createLaneAction,
  startRunAction,
} from "@/lib/actions";
import {
  listCompanyAgents,
  listCompanyLanes,
  listCompanyRuns,
  type RunStatus,
} from "@/lib/data";
import { requireWorkspaceSession } from "@/lib/server-session";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { StatusBadge, type StatusVariant } from "@/components/ui/StatusBadge";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";

const RUN_BADGE: Record<RunStatus, { variant: StatusVariant; label: string }> = {
  queued: { variant: "pending", label: "Queued" },
  awaiting_approval: { variant: "pending", label: "Needs approval" },
  running: { variant: "running", label: "Running" },
  succeeded: { variant: "neutral", label: "Succeeded" },
  failed: { variant: "error", label: "Failed" },
  cancelled: { variant: "neutral", label: "Cancelled" },
};

export default function AgentsPage() {
  const session = requireWorkspaceSession("/agents");
  const agents = listCompanyAgents(session);
  const lanes = listCompanyLanes(session);
  const runs = listCompanyRuns(session, 25);

  return (
    <WorkspaceShell
      session={session}
      currentPath="/agents"
      title="Agents, lanes & run history"
      subtitle="Build custom playbooks, organize task lanes, and enforce human approval + step caps on every run."
      actions={
        <a
          href="/api/export?format=csv&table=runs"
          className="inline-flex h-8 items-center rounded-pill border border-border bg-surface px-3 text-xs font-semibold text-text hover:border-border-input focus-ring"
        >
          Export runs CSV
        </a>
      }
    >
      <div className="flex flex-col gap-8">
        <section aria-labelledby="roster-heading" className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <h2 id="roster-heading" className="sr-only">
            Agent roster
          </h2>
          {agents.map((agent) => {
            const busy = agent.status === "running";
            return (
              <article
                key={agent.id}
                className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-6 shadow-card"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-text">{agent.name}</h3>
                    <p className="text-xs text-muted">
                      {agent.kind} · {agent.approvalMode} mode · {agent.stepBudget} max steps
                    </p>
                  </div>
                  <StatusBadge
                    variant={busy ? "running" : "neutral"}
                    label={busy ? "Active" : "Idle"}
                  />
                </div>
                {agent.instructions && (
                  <p className="text-xs text-muted">{agent.instructions}</p>
                )}
                <ul className="flex flex-wrap gap-1.5" aria-label={`${agent.name} skills`}>
                  {agent.skills.map((s) => (
                    <li
                      key={s}
                      className="rounded-pill border border-border bg-bg px-2 py-0.5 text-xs text-muted"
                    >
                      {s}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex gap-2">
                  <form action={startRunAction}>
                    <input type="hidden" name="agentId" value={agent.id} />
                    <Button type="submit" variant="primary" size="sm" disabled={busy}>
                      {busy ? "Active" : "Start run"}
                    </Button>
                  </form>
                  <form action={startRunAction}>
                    <input type="hidden" name="agentId" value={agent.id} />
                    <input type="hidden" name="dryRun" value="1" />
                    <Button type="submit" variant="quiet" size="sm" disabled={busy}>
                      Dry run
                    </Button>
                  </form>
                </div>
              </article>
            );
          })}
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section
            aria-labelledby="custom-agent-heading"
            className="rounded-lg border border-border bg-surface p-6 shadow-card"
          >
            <h2 id="custom-agent-heading" className="text-lg font-semibold text-text">
              Write your own agent
            </h2>
            <p className="mt-1 text-sm text-muted">
              Define skills, instructions, approval gate, and a hard step ceiling.
            </p>
            <form action={createAgentAction} className="mt-4 flex flex-col gap-4">
              <Input
                id="agent-name"
                name="name"
                type="text"
                label="Agent name"
                required
                placeholder="Renewal radar"
              />
              <Input
                id="agent-skills"
                name="skills"
                type="text"
                label="Skills (comma-separated)"
                placeholder="Contract dates, Renewal drafts, Risk flags"
              />
              <Input
                id="agent-instructions"
                name="instructions"
                type="text"
                label="Operating instructions"
                placeholder="Flag contracts 30 days before renewal and stage a check-in note."
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label htmlFor="agent-approval" className="text-sm font-medium text-text">
                    Safety gate
                  </label>
                  <select
                    id="agent-approval"
                    name="approvalMode"
                    defaultValue="review"
                    className="h-10 rounded-md border border-border-input bg-bg px-3 text-sm text-text focus-ring"
                  >
                    <option value="review">Require human approval</option>
                    <option value="dry_run">Dry-run simulation only</option>
                    <option value="auto">Auto (read-only briefs)</option>
                  </select>
                </div>
                <Input
                  id="agent-budget"
                  name="stepBudget"
                  type="number"
                  label="Step cap"
                  defaultValue="10"
                  min={1}
                  max={50}
                />
              </div>
              <input type="hidden" name="kind" value="custom" />
              <div>
                <Button type="submit" variant="primary" size="md">
                  Add custom agent
                </Button>
              </div>
            </form>
          </section>

          <section
            aria-labelledby="lanes-heading"
            className="rounded-lg border border-border bg-surface p-6 shadow-card"
          >
            <h2 id="lanes-heading" className="text-lg font-semibold text-text">
              Task lanes
            </h2>
            <p className="mt-1 text-sm text-muted">
              Group agent runs and operator tasks by operating lane.
            </p>
            <ul className="mt-4 flex flex-col gap-2">
              {lanes.map((lane) => (
                <li
                  key={lane.id}
                  className="flex items-center justify-between rounded-md border border-border bg-bg px-3 py-2 text-sm text-text"
                >
                  <span>{lane.name}</span>
                  <span className="text-xs text-muted">Lane #{lane.sort || 1}</span>
                </li>
              ))}
            </ul>
            <form action={createLaneAction} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Input
                  id="lane-name"
                  name="name"
                  type="text"
                  label="New lane"
                  required
                  placeholder="Client onboarding"
                />
              </div>
              <Button type="submit" variant="quiet" size="md">
                Add lane
              </Button>
            </form>
          </section>
        </div>

        <section
          aria-labelledby="history-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="history-heading" className="text-lg font-semibold text-text">
            Run history
          </h2>
          {runs.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No runs recorded yet"
                hint="Trigger an agent above to record a full audit trail."
              />
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted">
                    <th className="pb-2 pr-4">Agent</th>
                    <th className="pb-2 pr-4">Status</th>
                    <th className="pb-2 pr-4">Mode</th>
                    <th className="pb-2 pr-4">Steps</th>
                    <th className="pb-2">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {runs.map((run) => {
                    const badge = RUN_BADGE[run.status];
                    return (
                      <tr key={run.id}>
                        <td className="py-3 pr-4 font-medium text-text">
                          {run.agentName || run.agentId}
                        </td>
                        <td className="py-3 pr-4">
                          <StatusBadge variant={badge.variant} label={badge.label} />
                        </td>
                        <td className="py-3 pr-4 text-muted">
                          {run.dryRun ? "Dry run" : run.requiresApproval ? "Approval gated" : "Standard"}
                        </td>
                        <td className="py-3 pr-4 text-muted">{run.stepsUsed}</td>
                        <td className="py-3">
                          {run.status === "awaiting_approval" ? (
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
                                  Cancel
                                </Button>
                              </form>
                            </div>
                          ) : (
                            <span className="text-xs text-muted">Recorded</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </WorkspaceShell>
  );
}
