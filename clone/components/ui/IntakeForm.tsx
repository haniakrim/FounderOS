"use client";

import { useState } from "react";
import { z } from "zod";
import { CreateBuildRequestInput } from "@/lib/schemas";

const TEAM_SIZE_LABELS: Record<string, string> = {
  just_me: "Just me",
  "2_5": "2–5",
  "6_15": "6–15",
  "16_50": "16–50",
  "50_plus": "50+",
};

const EMPTY: Record<string, string> = {
  name: "",
  email: "",
  companyName: "",
  teamSize: "",
  note: "",
};

function issuesToFieldErrors(
  issues: { path: PropertyKey[]; message: string }[]
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "");
    if (!key) continue;
    if (!map[key]) map[key] = issue.message;
  }
  return map;
}

export default function IntakeForm() {
  const [values, setValues] = useState(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);
  const [limited, setLimited] = useState(false);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  function setField(field: string, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  function validateLocally(): Record<string, string> {
    try {
      CreateBuildRequestInput.parse(values);
      return {};
    } catch (err) {
      if (err instanceof z.ZodError) {
        return issuesToFieldErrors(err.issues);
      }
      return { form: "Check the form and try again." };
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);
    setConflictMessage(null);
    setLimited(false);

    const localErrors = validateLocally();
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    setPending(true);
    try {
      const res = await fetch("/api/build-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          companyName: values.companyName,
          teamSize: values.teamSize,
          note: values.note,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        issues?: { path: PropertyKey[]; message: string }[];
      };

      if (res.status === 409) {
        setConflictMessage(
          data.error ??
            "You already have an open build request for this email. Reply to the confirmation email or wait for a reply."
        );
      } else if (res.status === 429) {
        setLimited(true);
      } else if (res.status === 400 && data.issues) {
        setFieldErrors(issuesToFieldErrors(data.issues));
      } else if (res.ok) {
        setDone(true);
      } else {
        setFormError(data.error ?? "Sending your request failed. Try again in a moment.");
      }
    } catch {
      setFormError("Could not reach the server. Try again in a moment.");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <div role="status" className="rounded-md border border-border bg-surface p-5 text-sm text-text">
        <p className="font-semibold">Request received.</p>
        <p className="mt-1 text-muted">
          Check your inbox — the confirmation email has everything you need before the call.
          Nothing has been charged.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {conflictMessage && (
        <div role="alert" className="rounded-md border border-border bg-surface p-4 text-sm text-text">
          {conflictMessage}
        </div>
      )}
      {limited && (
        <div role="alert" className="rounded-md border border-border bg-surface p-4 text-sm text-text">
          Too many requests, wait before trying again.
        </div>
      )}
      {formError && (
        <div role="alert" className="rounded-md border border-border bg-surface p-4 text-sm text-text">
          {formError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="dfy-name" className="text-xs font-medium text-muted">
            Name
          </label>
          <input
            id="dfy-name"
            type="text"
            className="focus-ring mt-1 block w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text"
            value={values.name}
            onChange={(e) => setField("name", e.target.value)}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? "dfy-name-error" : undefined}
          />
          {fieldErrors.name && (
            <p id="dfy-name-error" role="alert" className="mt-1 text-xs text-muted">
              {fieldErrors.name}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="dfy-email" className="text-xs font-medium text-muted">
            Email
          </label>
          <input
            id="dfy-email"
            type="email"
            className="focus-ring mt-1 block w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text"
            value={values.email}
            onChange={(e) => setField("email", e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "dfy-email-error" : undefined}
          />
          {fieldErrors.email && (
            <p id="dfy-email-error" role="alert" className="mt-1 text-xs text-muted">
              {fieldErrors.email}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="dfy-company" className="text-xs font-medium text-muted">
          Company
        </label>
        <input
          id="dfy-company"
          type="text"
          className="focus-ring mt-1 block w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text"
          value={values.companyName}
          onChange={(e) => setField("companyName", e.target.value)}
          aria-invalid={Boolean(fieldErrors.companyName)}
          aria-describedby={fieldErrors.companyName ? "dfy-company-error" : undefined}
        />
        {fieldErrors.companyName && (
          <p id="dfy-company-error" role="alert" className="mt-1 text-xs text-muted">
            {fieldErrors.companyName}
          </p>
        )}
      </div>

      <fieldset>
        <legend className="text-xs font-medium text-muted">Team size</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {Object.entries(TEAM_SIZE_LABELS).map(([value, label]) => {
            const selected = values.teamSize === value;
            return (
              <label
                key={value}
                className={
                  selected
                    ? "inline-flex cursor-pointer items-center rounded-pill border border-border bg-surface px-3 py-1 text-sm font-semibold text-text"
                    : "inline-flex cursor-pointer items-center rounded-pill border border-border bg-bg px-3 py-1 text-sm text-muted"
                }
              >
                <input
                  type="radio"
                  name="teamSize"
                  value={value}
                  className="sr-only"
                  checked={selected}
                  onChange={() => setField("teamSize", value)}
                />
                {label}
              </label>
            );
          })}
        </div>
        {fieldErrors.teamSize && (
          <p id="dfy-team-error" role="alert" className="mt-1 text-xs text-muted">
            {fieldErrors.teamSize}
          </p>
        )}
      </fieldset>

      <div>
        <label htmlFor="dfy-note" className="text-xs font-medium text-muted">
          Note (optional)
        </label>
        <textarea
          id="dfy-note"
          rows={3}
          className="focus-ring mt-1 block w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text"
          value={values.note}
          onChange={(e) => setField("note", e.target.value)}
          aria-invalid={Boolean(fieldErrors.note)}
          aria-describedby={fieldErrors.note ? "dfy-note-error" : undefined}
        />
        {fieldErrors.note && (
          <p id="dfy-note-error" role="alert" className="mt-1 text-xs text-muted">
            {fieldErrors.note}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={pending}
        className="focus-ring inline-flex h-10 w-full items-center justify-center rounded-pill border border-border bg-text px-4 text-sm font-semibold text-bg disabled:opacity-60"
      >
        Request a build-out call
      </button>
    </form>
  );
}
