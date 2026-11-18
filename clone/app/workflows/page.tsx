import { listCompanyAgents } from "@/lib/data";
import {
  createWorkflowAction,
  listCompanyWorkflows,
  runWorkflowAction,
} from "@/lib/governance";
import { requireWorkspaceSession } from "@/lib/server-session";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";

export default function WorkflowsPage() {
  const session = requireWorkspaceSession("/workflows");
  const workflows = listCompanyWorkflows(session);
  const agents = listCompanyAgents(session);

  return (
    <WorkspaceShell
      session={session}
      currentPath="/workflows"
      title="Saved workflows"
      subtitle="Save recurring agent jobs — weekly revenue briefs, Friday pipeline sweeps, or morning inbox triage — and trigger them in one click."
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <section
          aria-labelledby="wf-list-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card lg:col-span-2"
        >
          <h2 id="wf-list-heading" className="text-lg font-semibold text-text">
            All workflows ({workflows.length})
          </h2>
          {workflows.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No saved workflows yet"
                hint="Save a repeatable task on the right to run it anytime with one click."
              />
            </div>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {workflows.map((wf) => (
                <li
                  key={wf.id}
                  className="flex flex-col justify-between gap-3 rounded-md border border-border bg-bg p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-text">{wf.name}</h3>
                      <StatusBadge variant="neutral" label={wf.schedule} />
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      Agent: {wf.agentName || "Default assistant"}
                      {wf.prompt ? ` · ${wf.prompt}` : ""}
                    </p>
                  </div>
                  <form action={runWorkflowAction}>
                    <input type="hidden" name="workflowId" value={wf.id} />
                    <Button type="submit" variant="quiet" size="sm">
                      Run now
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="new-wf-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="new-wf-heading" className="text-lg font-semibold text-text">
            New workflow
          </h2>
          <form action={createWorkflowAction} className="mt-4 flex flex-col gap-4">
            <Input
              id="wf-name"
              name="name"
              type="text"
              label="Workflow name"
              required
              placeholder="Monday client SLA review"
            />
            <div className="flex flex-col gap-1">
              <label htmlFor="wf-agent" className="text-sm font-medium text-text">
                Assigned agent
              </label>
              <select
                id="wf-agent"
                name="agentId"
                defaultValue={agents[0]?.id ?? ""}
                className="h-10 rounded-md border border-border-input bg-bg px-3 text-sm text-text focus-ring"
              >
                {agents.map((ag) => (
                  <option key={ag.id} value={ag.id}>
                    {ag.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="wf-schedule" className="text-sm font-medium text-text">
                Cadence
              </label>
              <select
                id="wf-schedule"
                name="schedule"
                defaultValue="manual"
                className="h-10 rounded-md border border-border-input bg-bg px-3 text-sm text-text focus-ring"
              >
                <option value="manual">Manual one-click</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>
            <Input
              id="wf-prompt"
              name="prompt"
              type="text"
              label="Task instructions"
              placeholder="Summarize unread priority threads and proposals > 7 days old."
            />
            <Button type="submit" variant="primary" size="md">
              Save workflow
            </Button>
          </form>
        </section>
      </div>
    </WorkspaceShell>
  );
}
