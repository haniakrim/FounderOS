import { createTaskAction, moveTaskStatusAction } from "@/lib/actions";
import { listCompanyLanes, listCompanyTasks, type TaskItem } from "@/lib/data";
import { requireWorkspaceSession } from "@/lib/server-session";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";

const COLUMNS: Array<{ key: TaskItem["status"]; label: string }> = [
  { key: "todo", label: "To do" },
  { key: "doing", label: "In progress" },
  { key: "in_review", label: "In review" },
  { key: "done", label: "Done" },
];

export default function TasksPage() {
  const session = requireWorkspaceSession("/tasks");
  const tasks = listCompanyTasks(session);
  const lanes = listCompanyLanes(session);

  return (
    <WorkspaceShell
      session={session}
      currentPath="/tasks"
      title="Task board"
      subtitle="Keep daily execution moving across lanes without nested sub-menus."
      actions={
        <a
          href="/api/export?format=csv&table=tasks"
          className="inline-flex h-8 items-center rounded-pill border border-border bg-surface px-3 text-xs font-semibold text-text hover:border-border-input focus-ring"
        >
          Export tasks CSV
        </a>
      }
    >
      <div className="flex flex-col gap-8">
        <section
          aria-labelledby="add-task-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="add-task-heading" className="text-base font-semibold text-text">
            Add task
          </h2>
          <form
            action={createTaskAction}
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="sm:col-span-2">
              <Input
                id="task-title"
                name="title"
                type="text"
                label="Task"
                required
                placeholder="Send signed SOW to Harborcraft"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="task-lane" className="text-sm font-medium text-text">
                Lane
              </label>
              <select
                id="task-lane"
                name="laneId"
                defaultValue={lanes[0]?.id ?? ""}
                className="h-10 rounded-md border border-border-input bg-bg px-3 text-sm text-text focus-ring"
              >
                <option value="">Unassigned</option>
                {lanes.map((lane) => (
                  <option key={lane.id} value={lane.id}>
                    {lane.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <Button type="submit" variant="primary" size="md" className="w-full">
                Add task
              </Button>
            </div>
          </form>
        </section>

        {tasks.length === 0 ? (
          <div className="rounded-lg border border-border bg-surface p-6 shadow-card">
            <EmptyState
              title="Your task board is clear"
              hint="Add a task above or press Command+K from any screen."
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {COLUMNS.map((col) => {
              const items = tasks.filter((t) => t.status === col.key);
              return (
                <section
                  key={col.key}
                  aria-label={col.label}
                  className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-card"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-text">{col.label}</h3>
                    <StatusBadge variant="neutral" label={String(items.length)} />
                  </div>
                  {items.length === 0 ? (
                    <p className="py-4 text-xs text-muted">Nothing {col.label.toLowerCase()}.</p>
                  ) : (
                    items.map((item) => (
                      <article
                        key={item.id}
                        className="flex flex-col gap-2 rounded-md border border-border bg-bg p-3"
                      >
                        <p className="text-sm font-medium text-text">{item.title}</p>
                        {item.laneName && (
                          <span className="self-start rounded-pill border border-border px-2 py-0.5 text-xs text-muted">
                            {item.laneName}
                          </span>
                        )}
                        <div className="flex flex-wrap gap-1 pt-1">
                          {COLUMNS.filter((c) => c.key !== item.status).map((target) => (
                            <form key={target.key} action={moveTaskStatusAction}>
                              <input type="hidden" name="taskId" value={item.id} />
                              <input type="hidden" name="status" value={target.key} />
                              <button
                                type="submit"
                                className="rounded-pill border border-border px-2 py-0.5 text-xs text-muted hover:border-border-input hover:text-text focus-ring"
                              >
                                {target.label}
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
