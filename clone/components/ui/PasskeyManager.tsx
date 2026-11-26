"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";

interface PasskeyRow {
  id: string;
  label: string;
  createdAt: number;
  backedUp: boolean;
}

export function PasskeyManager() {
  const [items, setItems] = useState<PasskeyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/passkey/identities", { cache: "no-store" });
      if (res.status === 401) {
        setItems([]);
        setError(null);
        return;
      }
      const data = (await res.json()) as { passkeys?: PasskeyRow[] };
      setItems(data.passkeys ?? []);
      setError(null);
    } catch {
      setError("Could not load your passkeys.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function addPasskey() {
    setBusy(true);
    setError(null);
    try {
      const optsRes = await fetch("/api/auth/passkey/register-options");
      const options = (await optsRes.json()) as { error?: string };
      if (!optsRes.ok) {
        setError(options.error ?? "Could not start passkey setup.");
        return;
      }
      const { startRegistration, browserSupportsWebAuthn } = await import(
        "@simplewebauthn/browser"
      );
      if (!browserSupportsWebAuthn()) {
        setError("This browser does not support passkeys.");
        return;
      }
      const attestation = await startRegistration({ optionsJSON: options as never });
      const regRes = await fetch("/api/auth/passkey/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response: attestation }),
      });
      const regData = (await regRes.json()) as { error?: string };
      if (!regRes.ok) {
        setError(regData.error ?? "Passkey setup did not complete.");
        return;
      }
      await load();
    } catch {
      setError("Passkey setup was cancelled or could not start.");
    } finally {
      setBusy(false);
    }
  }

  async function removePasskey(id: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/auth/passkey/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not remove that passkey.");
        return;
      }
      await load();
    } catch {
      setError("Could not remove that passkey.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {loading ? (
        <p className="text-sm text-muted">Loading your passkeys…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted">No passkeys yet on this account.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-md border border-border bg-bg px-3 py-2"
            >
              <span className="text-sm text-text">
                {item.label} ·{" "}
                <span className="text-muted">
                  {new Date(item.createdAt * 1000).toLocaleDateString()}
                </span>
                {item.backedUp ? <span className="text-success"> · backed up</span> : null}
              </span>
              <Button
                type="button"
                variant="quiet"
                size="sm"
                disabled={busy}
                onClick={() => removePasskey(item.id)}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div>
        <Button type="button" variant="quiet" size="md" loading={busy} onClick={addPasskey}>
          Add a passkey
        </Button>
      </div>
    </div>
  );
}
