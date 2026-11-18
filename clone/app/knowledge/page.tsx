import { createKnowledgeAction } from "@/lib/actions";
import { listCompanyKnowledge } from "@/lib/data";
import { requireWorkspaceSession } from "@/lib/server-session";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";

export default function KnowledgePage({
  searchParams,
}: {
  searchParams?: { q?: string };
}) {
  const session = requireWorkspaceSession("/knowledge");
  const query = searchParams?.q?.trim() ?? "";
  const items = listCompanyKnowledge(session, query || undefined);

  return (
    <WorkspaceShell
      session={session}
      currentPath="/knowledge"
      title="Knowledge core"
      subtitle="Company SOPs, pricing guardrails, and operating notes that ground your agents."
      actions={
        <a
          href="/api/export?format=csv&table=knowledge"
          className="inline-flex h-8 items-center rounded-pill border border-border bg-surface px-3 text-xs font-semibold text-text hover:border-border-input focus-ring"
        >
          Export knowledge CSV
        </a>
      }
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <form method="GET" action="/knowledge" className="flex gap-2">
            <div className="flex-1">
              <Input
                id="knowledge-search"
                name="q"
                type="text"
                label="Search company context"
                defaultValue={query}
                placeholder="Filter by title, body, or tag..."
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" variant="quiet" size="md">
                Filter
              </Button>
            </div>
          </form>

          {items.length === 0 ? (
            <div className="rounded-lg border border-border bg-surface p-6 shadow-card">
              <EmptyState
                title={query ? "No notes matched your filter" : "Knowledge core is empty"}
                hint="Save an SOP or pricing rule on the right so agents follow your playbook."
              />
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-6 shadow-card"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-semibold text-text">{item.title}</h2>
                    <StatusBadge variant="neutral" label={item.source} />
                  </div>
                  <p className="text-sm text-text">{item.body}</p>
                  {item.tags.length > 0 && (
                    <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
                      {item.tags.map((tag) => (
                        <li
                          key={tag}
                          className="rounded-pill border border-border bg-bg px-2.5 py-0.5 text-xs text-muted"
                        >
                          {tag}
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>

        <section
          aria-labelledby="add-knowledge-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="add-knowledge-heading" className="text-lg font-semibold text-text">
            Add playbook note
          </h2>
          <form action={createKnowledgeAction} className="mt-4 flex flex-col gap-4">
            <Input
              id="kn-title"
              name="title"
              type="text"
              label="Title"
              required
              placeholder="Refund and cancellation policy"
            />
            <div className="flex flex-col gap-1">
              <label htmlFor="kn-body" className="text-sm font-medium text-text">
                Operating guidance
              </label>
              <textarea
                id="kn-body"
                name="body"
                rows={5}
                className="w-full rounded-md border border-border-input bg-bg p-3 text-sm text-text placeholder:text-muted focus-ring"
                placeholder="Write clear rules your agents must respect..."
              />
            </div>
            <Input
              id="kn-tags"
              name="tags"
              type="text"
              label="Tags (comma-separated)"
              placeholder="billing, support, sop"
            />
            <Button type="submit" variant="primary" size="md">
              Save to knowledge core
            </Button>
          </form>
        </section>
      </div>
    </WorkspaceShell>
  );
}
