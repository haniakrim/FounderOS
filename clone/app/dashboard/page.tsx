import {
  approveRunAction,
  cancelRunAction,
  startRunAction,
} from "@/lib/actions";
import {
  getCompanyRunWithEvents,
  listCompanyAgents,
  listCompanyDeals,
  listCompanyFinanceEntries,
  listCompanyInboxMessages,
  listCompanyRuns,
  listCompanyTasks,
  type Agent,
  type Run,
  type RunEvent,
  type RunStatus,
} from "@/lib/data";
import { requireWorkspaceSession } from "@/lib/server-session";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge, type StatusVariant } from "@/components/ui/StatusBadge";
import { TextLink } from "@/components/ui/TextLink";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";

const RUN_VARIANT: Record<RunStatus, StatusVariant> = {
  queued: "pending",
  awaiting_approval: "pending",
  running: "running",
  succeeded: "neutral",
  failed: "error",
  cancelled: "neutral",
};

const RUN_LABEL: Record<RunStatus, string> = {
  queued: "Queued",
  awaiting_approval: "Awaiting approval",
  running: "Running",
  succeeded: "Succeeded",
  failed: "Failed",
  cancelled: "Cancelled",
};

const EVENT_KIND_LABEL: Record<RunEvent["kind"], string> = {
  message: "Summary",
  tool_call: "Check",
  decision: "Guardrail",
  error: "Error",
  finish: "Completed",
};

function formatDollars(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents) / 100;
  return `${sign}$${abs.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function AgentCard({ agent }: { agent: Agent }) {
  const isBusy = agent.status === "running";
  return (
    <article className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-6 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-text">{agent.name}</h3>
          <p className="mt-0.5 text-xs text-muted">
            {agent.approvalMode === "review"
              ? "Holds external actions for approval"
              : agent.approvalMode === "dry_run"
              ? "Dry-run simulation only"
              : "Auto-runs read-only briefs"}{" "}
            · {agent.stepBudget}-step cap
          </p>
        </div>
        <StatusBadge
          variant={isBusy ? "running" : "neutral"}
          label={isBusy ? "Active" : "Idle"}
        />
      </div>

      <ul className="flex flex-wrap gap-1.5" aria-label={`${agent.name} capabilities`}>
        {agent.skills.map((skill) => (
          <li key={skill} className="rounded-pill border border-border bg-bg px-2.5 py-0.5 text-xs text-muted">
            {skill}
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-wrap gap-2">
        <form action={startRunAction}>
          <input type="hidden" name="agentId" value={agent.id} />
          <Button type="submit" variant="primary" size="sm" disabled={isBusy}>
            {isBusy ? "Run active" : "Start run"}
          </Button>
        </form>
        <form action={startRunAction}>
          <input type="hidden" name="agentId" value={agent.id} />
          <input type="hidden" name="dryRun" value="1" />
          <Button type="submit" variant="quiet" size="sm" disabled={isBusy}>
            Dry run
          </Button>
        </form>
      </div>
    </article>
  );
}

function TimelinePanel({ run, events }: { run: Run; events: RunEvent[] }) {
  return (
    <section
      aria-labelledby="timeline-title"
      className="rounded-lg border border-border bg-surface p-6 shadow-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="timeline-title" className="text-lg font-semibold text-text">
            Latest run timeline
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted">{run.agentName || "Agent"}</span>
            <StatusBadge variant={RUN_VARIANT[run.status]} label={RUN_LABEL[run.status]} />
            {run.dryRun && <StatusBadge variant="neutral" label="Dry run" />}
          </div>
        </div>

        {run.status === "awaiting_approval" && (
          <div className="flex items-center gap-2">
            <form action={approveRunAction}>
              <input type="hidden" name="runId" value={run.id} />
              <Button type="submit" variant="primary" size="sm">
                Approve & execute
              </Button>
            </form>
            <form action={cancelRunAction}>
              <input type="hidden" name="runId" value={run.id} />
              <Button type="submit" variant="quiet" size="sm">
                Cancel
              </Button>
            </form>
          </div>
        )}
      </div>

      {events.length === 0 ? (
        <p className="pt-6 text-sm text-muted">
          This run is queued. Steps appear here as the worker executes them.
        </p>
      ) : (
        <ol className="mt-5 flex flex-col gap-3">
          {events.map((event) => (
            <li key={event.id} className="flex gap-3 border-l-2 border-border pb-1 pl-4">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium uppercase tracking-wide text-muted">
                  {EVENT_KIND_LABEL[event.kind]}
                </span>
                <p className="text-sm text-text">{event.text}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default function DashboardPage() {
  const session = requireWorkspaceSession("/dashboard");
  const agents = listCompanyAgents(session);
  const runs = listCompanyRuns(session, 10);
  const unreadMessages = listCompanyInboxMessages(session, { unreadOnly: true });
  const deals = listCompanyDeals(session);
  const tasks = listCompanyTasks(session);
  const finance = listCompanyFinanceEntries(session);

  const openDealsValue = deals
    .filter((d) => d.stage !== "lost")
    .reduce((sum, d) => sum + d.valueCents, 0);
  const openTasksCount = tasks.filter((t) => t.status !== "done").length;
  const netCashCents = finance.reduce((sum, f) => sum + f.amountCents, 0);
  const pendingApprovals = runs.filter((r) => r.status === "awaiting_approval");

  const latestRun = runs[0] ?? null;
  const latestEvents = latestRun ? getCompanyRunWithEvents(session, latestRun.id).events : [];

  return (
    <WorkspaceShell
      session={session}
      currentPath="/dashboard"
      title="Company overview"
      subtitle="Live operating picture across agents, client pipeline, inbox, tasks, and cash."
      actions={
        <a
          href="/api/export"
          className="inline-flex h-8 items-center rounded-pill border border-border bg-surface px-3 text-xs font-semibold text-text hover:border-border-input focus-ring"
        >
          Export workspace JSON
        </a>
      }
    >
      <div className="flex flex-col gap-8">
        <section aria-label="Operating metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg border border-border bg-surface p-5 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Unread inbox</p>
            <p className="mt-2 text-xl font-semibold text-text">{unreadMessages.length}</p>
            <p className="mt-1 text-xs text-muted">
              <TextLink href="/inbox" variant="inline">
                Review threads
              </TextLink>
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface p-5 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Active pipeline</p>
            <p className="mt-2 text-xl font-semibold text-text">{formatDollars(openDealsValue)}</p>
            <p className="mt-1 text-xs text-muted">
              <TextLink href="/deals" variant="inline">
                {deals.length} deals tracked
              </TextLink>
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface p-5 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Open tasks</p>
            <p className="mt-2 text-xl font-semibold text-text">{openTasksCount}</p>
            <p className="mt-1 text-xs text-muted">
              <TextLink href="/tasks" variant="inline">
                Open board
              </TextLink>
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface p-5 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Recorded net cash</p>
            <p className="mt-2 text-xl font-semibold text-text">{formatDollars(netCashCents)}</p>
            <p className="mt-1 text-xs text-muted">
              <TextLink href="/finance" variant="inline">
                View ledger
              </TextLink>
            </p>
          </div>
        </section>

        {pendingApprovals.length > 0 && (
          <section
            aria-labelledby="approval-banner-title"
            className="rounded-lg border border-accent bg-surface p-5 shadow-card"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 id="approval-banner-title" className="text-base font-semibold text-text">
                  {pendingApprovals.length} agent run waiting for your approval
                </h2>
                <p className="mt-0.5 text-sm text-muted">
                  Nothing leaves your workspace until you approve queued actions.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <form action={approveRunAction}>
                  <input type="hidden" name="runId" value={pendingApprovals[0].id} />
                  <Button type="submit" variant="primary" size="sm">
                    Approve {pendingApprovals[0].agentName}
                  </Button>
                </form>
                <form action={cancelRunAction}>
                  <input type="hidden" name="runId" value={pendingApprovals[0].id} />
                  <Button type="submit" variant="quiet" size="sm">
                    Reject
                  </Button>
                </form>
              </div>
            </div>
          </section>
        )}

        <section aria-labelledby="roster-title" className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="roster-title" className="text-lg font-semibold text-text">
              Your agents
            </h2>
            <TextLink href="/agents" variant="standalone">
              Manage lanes & custom agents
            </TextLink>
          </div>
          {agents.length === 0 ? (
            <div className="rounded-lg border border-border bg-surface p-6 shadow-card">
              <EmptyState
                title="No agents configured yet"
                hint="Add an assistant or monitor agent on the Agents page."
                action={<TextLink href="/agents" variant="standalone">Create an agent</TextLink>}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {agents.map((agent) => (
                <AgentCard key={agent.id} agent={agent} />
              ))}
            </div>
          )}
        </section>

        {latestRun ? (
          <TimelinePanel run={latestRun} events={latestEvents} />
        ) : (
          <section className="rounded-lg border border-border bg-surface p-6 shadow-card">
            <EmptyState
              title="No agent has run yet"
              hint="Start a run or dry run above and every step will appear here."
            />
          </section>
        )}
      </div>
    </WorkspaceShell>
  );
}
