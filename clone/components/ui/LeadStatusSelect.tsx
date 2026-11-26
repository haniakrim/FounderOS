"use client";

import { useState } from "react";

const STATUSES = ["new", "replied", "booked", "won", "archived"] as const;

export type LeadStatus = (typeof STATUSES)[number];

export function LeadStatusSelect({
  id,
  status,
}: {
  id: string;
  status: LeadStatus;
}) {
  const [value, setValue] = useState<LeadStatus>(status);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function update(next: LeadStatus) {
    const previous = value;
    setValue(next);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/build-requests/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setValue(previous);
        setError(data.error ?? "Could not update the status.");
      }
    } catch {
      setValue(previous);
      setError("Could not update the status.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <label className="sr-only" htmlFor={`lead-status-${id}`}>
        Status
      </label>
      <select
        id={`lead-status-${id}`}
        value={value}
        disabled={busy}
        onChange={(e) => update(e.target.value as LeadStatus)}
        className="h-8 rounded-md border border-border bg-bg px-2 text-sm text-text focus-ring"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      {error && (
        <span role="alert" className="text-xs text-danger">
          {error}
        </span>
      )}
    </div>
  );
}
