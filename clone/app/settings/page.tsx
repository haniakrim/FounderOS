import {
  deleteAccountAction,
  renameCompanyAction,
  signOutEverywhereAction,
} from "@/lib/actions";
import { requireWorkspaceSession } from "@/lib/server-session";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";
import { PasskeyManager } from "@/components/ui/PasskeyManager";

export default function SettingsPage() {
  const session = requireWorkspaceSession("/settings");

  return (
    <WorkspaceShell
      session={session}
      currentPath="/settings"
      title="Workspace settings & data portability"
      subtitle="White-label workspace identity, session security, full exports, and permanent account deletion."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="whitelabel-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="whitelabel-heading" className="text-lg font-semibold text-text">
            Workspace identity
          </h2>
          <p className="mt-1 text-sm text-muted">
            Rename how your company appears in the sidebar and exported reports.
          </p>
          <form action={renameCompanyAction} className="mt-4 flex flex-col gap-4">
            <Input
              id="settings-company-name"
              name="companyName"
              type="text"
              label="Company display name"
              required
              defaultValue={session.companyName ?? ""}
            />
            <div>
              <Button type="submit" variant="primary" size="md">
                Save workspace name
              </Button>
            </div>
          </form>
        </section>

        <section
          aria-labelledby="export-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="export-heading" className="text-lg font-semibold text-text">
            Zero-lock-in data export
          </h2>
          <p className="mt-1 text-sm text-muted">
            Download every record in open JSON or relational CSV at any time.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href="/api/export"
              className="inline-flex h-10 items-center rounded-pill bg-accent px-4 text-sm font-semibold text-on-accent focus-ring"
            >
              Download full JSON archive
            </a>
            <a
              href="/api/export?format=csv&table=deals"
              className="inline-flex h-10 items-center rounded-pill border border-border bg-bg px-4 text-sm font-semibold text-text hover:border-border-input focus-ring"
            >
              Deals CSV
            </a>
            <a
              href="/api/export?format=csv&table=tasks"
              className="inline-flex h-10 items-center rounded-pill border border-border bg-bg px-4 text-sm font-semibold text-text hover:border-border-input focus-ring"
            >
              Tasks CSV
            </a>
            <a
              href="/api/export?format=csv&table=finance"
              className="inline-flex h-10 items-center rounded-pill border border-border bg-bg px-4 text-sm font-semibold text-text hover:border-border-input focus-ring"
            >
              Finance CSV
            </a>
          </div>
        </section>

        <section
          aria-labelledby="sessions-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="sessions-heading" className="text-lg font-semibold text-text">
            Session security
          </h2>
          <p className="mt-1 text-sm text-muted">
            Signed in as <strong>{session.email}</strong> ({session.role}). Revoke active sessions across every browser and device.
          </p>
          <form action={signOutEverywhereAction} className="mt-4">
            <Button type="submit" variant="quiet" size="md">
              Sign out everywhere
            </Button>
          </form>
        </section>

        <section
          aria-labelledby="passkeys-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="passkeys-heading" className="text-lg font-semibold text-text">
            Passkeys
          </h2>
          <p className="mt-1 text-sm text-muted">
            Sign in with a device passkey instead of a password. Keep at least one way in at all times.
          </p>
          <div className="mt-4">
            <PasskeyManager />
          </div>
        </section>

        <section
          aria-labelledby="danger-heading"
          className="rounded-lg border border-danger bg-surface p-6 shadow-card"
        >
          <h2 id="danger-heading" className="text-lg font-semibold text-text">
            Delete account & workspace
          </h2>
          <p className="mt-1 text-sm text-muted">
            Permanently deletes your operator login, company workspace, deals, messages, tasks, and agent history via SQLite cascade.
          </p>
          <form action={deleteAccountAction} className="mt-4">
            <Button type="submit" variant="danger" size="md">
              Permanently delete account
            </Button>
          </form>
        </section>
      </div>
    </WorkspaceShell>
  );
}
