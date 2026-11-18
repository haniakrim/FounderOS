"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Command, X } from "lucide-react";
import { Button } from "./Button";
import { Input } from "./Input";

type CaptureKind = "task" | "deal" | "knowledge";

export function QuickCaptureModal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<CaptureKind>("task");
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    setError(null);
    try {
      const endpoint =
        kind === "task"
          ? "/api/tasks"
          : kind === "deal"
          ? "/api/deals"
          : "/api/knowledge";
      const payload =
        kind === "task"
          ? { title: title.trim() }
          : kind === "deal"
          ? { name: title.trim(), notes: detail.trim() || undefined }
          : { title: title.trim(), body: detail.trim() };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Could not save item.");
        setSaving(false);
        return;
      }
      setTitle("");
      setDetail("");
      setSaving(false);
      setOpen(false);
      router.refresh();
    } catch {
      setError("Network error while saving.");
      setSaving(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="quiet"
        size="sm"
        onClick={() => setOpen(true)}
        aria-label="Quick capture (Command K)"
      >
        <Command size={14} aria-hidden="true" />
        <span>Quick capture</span>
      </Button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-capture-title"
          className="fixed inset-0 z-40 flex items-center justify-center bg-bg px-4"
        >
          <div className="w-full max-w-[var(--layout-card-w)] rounded-lg border border-border bg-surface p-6 shadow-pop">
            <div className="flex items-center justify-between gap-2">
              <h2 id="quick-capture-title" className="text-lg font-semibold text-text">
                Quick capture
              </h2>
              <button
                type="button"
                aria-label="Close quick capture"
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-pill text-muted hover:text-text focus-ring"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 flex gap-2" role="tablist" aria-label="Capture type">
              {(["task", "deal", "knowledge"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={kind === tab}
                  onClick={() => setKind(tab)}
                  className={`rounded-pill border px-3 py-1 text-xs font-medium focus-ring ${
                    kind === tab
                      ? "border-accent bg-accent text-on-accent"
                      : "border-border bg-bg text-muted hover:text-text"
                  }`}
                >
                  {tab === "task" ? "Task" : tab === "deal" ? "Client deal" : "Knowledge note"}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
              <Input
                id="qc-title"
                label={kind === "deal" ? "Client or deal name" : "Title"}
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  kind === "task"
                    ? "Follow up on contract redlines"
                    : kind === "deal"
                    ? "Beacon Health Q1 Advisory"
                    : "Support escalation policy"
                }
              />
              {kind !== "task" && (
                <Input
                  id="qc-detail"
                  label={kind === "deal" ? "Notes" : "Context for agents"}
                  type="text"
                  value={detail}
                  onChange={(e) => setDetail(e.target.value)}
                  placeholder="Optional summary or rule"
                />
              )}
              {error && (
                <p role="alert" className="text-sm text-danger">
                  {error}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="quiet" size="md" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="md" loading={saving}>
                  Save to workspace
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
