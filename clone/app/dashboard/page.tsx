import { AppHeader } from "@/components/ui/AppHeader";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge, type StatusVariant } from "@/components/ui/StatusBadge";
import {
  latestRunOverall,
  listAgents,
  listRunEvents,
} from "@/lib/data";
import { startRunAction } from "@/lib/actions";
import type { Agent, Run, RunEvent, RunStatus } from "@/lib/data";

const RUN_VARIANT: Record<RunStatus, StatusVariant> = {
  queued: "pending",
  running: "running",
  succeeded: "neutral",
  failed: "error",
};

const RUN_LABEL: Record<RunStatus, string> = {
  queued: "Queued",
  running: "Running",
  succeeded: "Succeeded",
  failed: "Failed",
};

const AGENT_VARIANT: Record<Agent["status"], StatusVariant> = {
  idle: "neutral",
  running: "running",
};

const AGENT_LABEL: Record<Agent["status"], string> = {
  idle: "Idle",
  running: "Running",
};

const EVENT_KIND_LABEL: Record<RunEvent["kind"], string> = {
  message: "Message",
  tool_call: "Tool call",
  decision: "Decision",
  finish: "Finished",
};

function AgentCard({ agent }: { agent: Agent }) {
  return (
    <article className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-6 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-text">{agent.name}</h3>
        <StatusBadge variant={AGENT_VARIANT[agent.status]} label={AGENT_LABEL[agent.status]} />
      </div>
      <ul className="flex flex-wrap gap-1.5" aria-label={`${agent.name} skills`}>
        {agent.skills.map((skill) => (
          <li
            key={skill}
            className="rounded-pill bg-bg px-2 py-0.5 text-xs text-muted"
          >
            {skill}
          </li>
        ))}
      </ul>
      <form action={startRunAction} className="mt-auto">
        <input type="hidden" name="agentId" value={agent.id} />
        <Button type="submit" variant="quiet" size="md" disabled={agent.status === "running"}>
          {agent.status === "running" ? "Run in queue" : "Start run"}
        </Button>
      </form>
    </article>
  );
}

function TimelinePanel({ run, agentName, events }: { run: Run; agentName: string; events: RunEvent[] }) {
  return (
    <section aria-labelledby="timeline-title" className="rounded-lg border border-border bg-surface p-6 shadow-card">
      <h2 id="timeline-title" className="text-lg font-semibold text-text">
        Run timeline
      </h2>
      <div className="mt-3 flex items-center gap-2">
        <span className="text-sm text-muted">{agentName}</span>
        <StatusBadge variant={RUN_VARIANT[run.status]} label={RUN_LABEL[run.status]} />
      </div>
      {events.length === 0 ? (
        <p className="pt-6 text-sm text-muted">
          This run is in the queue. Events land here as the agent works.
        </p>
      ) : (
        <ol className="mt-4 flex flex-col gap-3">
          {events.map((event) => (
            <li key={event.id} className="flex gap-3 border-l-2 border-border pl-4 pb-1">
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
  const agents = listAgents();
  const latestRun = latestRunOverall();
  const timelineAgent = latestRun ? agents.find((agent) => agent.id === latestRun.agentId) : undefined;
  const timelineEvents = latestRun ? listRunEvents(latestRun.id) : [];

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <AppHeader />
      <main id="main" className="w-full px-4 pb-16 pt-8 md:px-10">
        <div className="flex flex-col gap-8">
          <section aria-labelledby="roster-title" className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-3">
              <h1 id="roster-title" className="text-lg font-semibold text-text">
                Your agents
              </h1>
              <span className="text-sm text-muted">{agents.length} on the roster</span>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {agents.map((agent) => (
                <AgentCard key={agent.id} agent={agent} />
              ))}
            </div>
          </section>
          {latestRun && timelineAgent ? (
            <TimelinePanel run={latestRun} agentName={timelineAgent.name} events={timelineEvents} />
          ) : (
            <section className="rounded-lg border border-border bg-surface p-6 shadow-card">
              <EmptyState
                title="No agent has run yet"
                hint="Start a run above and its timeline shows up here."
              />
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
