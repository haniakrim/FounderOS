import { requireWorkspaceSession } from "@/lib/server-session";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";

const ROADMAP = [
  {
    title: "Approval-gated agent runs with hard step budgets",
    state: "shipped" as const,
    detail: "Agents pause at awaiting_approval before external writes and halt at your step ceiling.",
  },
  {
    title: "Zero-lock-in JSON & relational CSV workspace exports",
    state: "shipped" as const,
    detail: "Full workspace bundle plus per-department CSV exports with preserved foreign-key labels.",
  },
  {
    title: "Command+K global quick capture",
    state: "shipped" as const,
    detail: "Capture tasks, client deals, or knowledge rules from any screen without losing context.",
  },
  {
    title: "Unified inbox, client funnel, task board, and finance ledger",
    state: "shipped" as const,
    detail: "Single SQLite WAL store with strict tenant scoping and idempotent webhook ingestion.",
  },
  {
    title: "WebAuthn hardware passkey enrollment",
    state: "planned" as const,
    detail: "Register Touch ID / YubiKey credentials alongside password and single-use email links.",
  },
  {
    title: "Litestream continuous S3 backup helper",
    state: "planned" as const,
    detail: "One-command WAL replication script for self-hosted Fly and Render volumes.",
  },
];

export default function RoadmapPage() {
  const session = requireWorkspaceSession("/roadmap");

  return (
    <WorkspaceShell
      session={session}
      currentPath="/roadmap"
      title="Product roadmap"
      subtitle="What is live in your workspace today and what is queued next."
    >
      <div className="flex flex-col gap-4">
        {ROADMAP.map((item) => (
          <article
            key={item.title}
            className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-6 shadow-card sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <h2 className="text-base font-semibold text-text">{item.title}</h2>
              <p className="mt-1 text-sm text-muted">{item.detail}</p>
            </div>
            <div className="shrink-0">
              <StatusBadge
                variant={item.state === "shipped" ? "running" : "pending"}
                label={item.state === "shipped" ? "Shipped" : "Planned"}
              />
            </div>
          </article>
        ))}
      </div>
    </WorkspaceShell>
  );
}
