import { listCompanyRuns } from "@/lib/data";
import { listCompanyAuditEvents } from "@/lib/governance";
import { requireWorkspaceSession } from "@/lib/server-session";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";

const KINDS = ["all", "workspace", "limits", "people", "workflow"] as const;

export default function TimelinePage({
  searchParams,
}: {
  searchParams?: { kind?: string };
}) {
  const session = requireWorkspaceSession("/timeline");
  const selectedKind = searchParams?.kind ?? "all";
  const audits = listCompanyAuditEvents(session, selectedKind);
  const recentRuns = listCompanyRuns(session, 10);

  return (
    <WorkspaceShell
      session={session}
      currentPath="/timeline"
      title="Activity timeline & audit log"
      subtitle="Chronological record of every agent run, limit change, invite, and security event in your workspace."
    >
      <div className="flex flex-col gap-8">
        <div className="flex flex-wrap gap-2" role="navigation" aria-label="Filter audit events">
          {KINDS.map((k) => {
            const active = selectedKind === k;
            return (
              <a
                key={k}
                href={k === "all" ? "/timeline" : `/timeline?kind=${k}`}
                className={`rounded-pill border px-3 py-1 text-xs font-medium capitalize focus-ring ${
                  active
                    ? "border-accent bg-accent text-on-accent"
                    : "border-border bg-surface text-muted hover:text-text"
                }`}
              >
                {k}
              </a>
            );
          })}
        </div>

        <section
          aria-labelledby="audit-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="audit-heading" className="text-lg font-semibold text-text">
            Audit log ({audits.length})
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase text-muted">
                  <th className="pb-2 pr-4">Actor</th>
                  <th className="pb-2 pr-4">Category</th>
                  <th className="pb-2">What happened</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {audits.map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-3 pr-4 font-medium text-text">{ev.actor}</td>
                    <td className="py-3 pr-4">
                      <StatusBadge variant="neutral" label={ev.kind} />
                    </td>
                    <td className="py-3 text-muted">{ev.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section
          aria-labelledby="run-feed-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="run-feed-heading" className="text-lg font-semibold text-text">
            Recent agent activity ({recentRuns.length})
          </h2>
          <ul className="mt-4 flex flex-col gap-2">
            {recentRuns.map((run) => (
              <li
                key={run.id}
                className="flex items-center justify-between rounded-md border border-border bg-bg p-3 text-sm"
              >
                <span className="font-medium text-text">
                  {run.agentName || run.agentId} ·{" "}
                  <span className="text-muted">{run.stepsUsed} steps</span>
                </span>
                <StatusBadge
                  variant={
                    run.status === "awaiting_approval"
                      ? "pending"
                      : run.status === "failed"
                      ? "error"
                      : "neutral"
                  }
                  label={run.status}
                />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </WorkspaceShell>
  );
}
