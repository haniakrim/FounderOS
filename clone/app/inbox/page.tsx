import {
  createChannelAction,
  syncInboxAction,
  toggleMessageReadAction,
} from "@/lib/actions";
import { listCompanyInboxChannels, listCompanyInboxMessages } from "@/lib/data";
import { requireWorkspaceSession } from "@/lib/server-session";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";

export default function InboxPage({
  searchParams,
}: {
  searchParams?: { unread?: string };
}) {
  const session = requireWorkspaceSession("/inbox");
  const unreadOnly = searchParams?.unread === "1";
  const channels = listCompanyInboxChannels(session);
  const messages = listCompanyInboxMessages(session, { unreadOnly });

  return (
    <WorkspaceShell
      session={session}
      currentPath="/inbox"
      title="Unified inbox"
      subtitle="Every client email, Slack thread, and forwarded note in one deduplicated queue."
      actions={
        <>
          <a
            href={unreadOnly ? "/inbox" : "/inbox?unread=1"}
            className="inline-flex h-8 items-center rounded-pill border border-border bg-surface px-3 text-xs font-semibold text-text hover:border-border-input focus-ring"
          >
            {unreadOnly ? "Show all threads" : "Filter unread only"}
          </a>
          <form action={syncInboxAction}>
            <Button type="submit" variant="quiet" size="sm">
              Sync channels
            </Button>
          </form>
          <a
            href="/api/export?format=csv&table=inbox"
            className="inline-flex h-8 items-center rounded-pill border border-border bg-surface px-3 text-xs font-semibold text-text hover:border-border-input focus-ring"
          >
            Export CSV
          </a>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <section aria-labelledby="messages-heading" className="lg:col-span-2">
          <h2 id="messages-heading" className="text-lg font-semibold text-text">
            Threads ({messages.length})
          </h2>
          {messages.length === 0 ? (
            <div className="mt-4 rounded-lg border border-border bg-surface p-6 shadow-card">
              <EmptyState
                title={unreadOnly ? "Zero unread threads" : "No messages synced yet"}
                hint="Connect a mailbox or Slack channel on the right to pull incoming threads."
              />
            </div>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {messages.map((msg) => (
                <li
                  key={msg.id}
                  className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-5 shadow-card"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-text">
                        {msg.subject || "(No subject)"}
                      </span>
                      {!msg.read && <StatusBadge variant="running" label="Unread" />}
                      {msg.priority && <StatusBadge variant="pending" label="Priority" />}
                    </div>
                    <span className="text-xs text-muted">
                      {msg.channelLabel || msg.channelKind}
                    </span>
                  </div>
                  <p className="text-xs text-muted">From: {msg.fromAddr || "Unknown sender"}</p>
                  <p className="text-sm text-text">{msg.snippet}</p>
                  <div className="pt-1">
                    <form action={toggleMessageReadAction}>
                      <input type="hidden" name="messageId" value={msg.id} />
                      <input type="hidden" name="read" value={msg.read ? "0" : "1"} />
                      <Button type="submit" variant="ghost" size="sm">
                        {msg.read ? "Mark unread" : "Mark read"}
                      </Button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="channels-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="channels-heading" className="text-lg font-semibold text-text">
            Channels
          </h2>
          <p className="mt-1 text-xs text-muted">
            Credentials stay in server env vars; unconfigured channels display honestly.
          </p>
          <ul className="mt-4 flex flex-col gap-2">
            {channels.map((ch) => (
              <li
                key={ch.id}
                className="flex items-center justify-between gap-2 rounded-md border border-border bg-bg p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-text">{ch.label}</p>
                  <p className="truncate text-xs text-muted">
                    {ch.kind.toUpperCase()} {ch.address ? `· ${ch.address}` : ""}
                  </p>
                </div>
                <StatusBadge
                  variant={
                    ch.status === "connected"
                      ? "running"
                      : ch.status === "error"
                      ? "error"
                      : "neutral"
                  }
                  label={
                    ch.status === "connected"
                      ? "Connected"
                      : ch.status === "error"
                      ? "Error"
                      : "Not configured"
                  }
                />
              </li>
            ))}
          </ul>

          <form action={createChannelAction} className="mt-6 flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-text">Add channel</h3>
            <div className="flex flex-col gap-1">
              <label htmlFor="ch-kind" className="text-sm font-medium text-text">
                Provider
              </label>
              <select
                id="ch-kind"
                name="kind"
                defaultValue="imap"
                className="h-10 rounded-md border border-border-input bg-bg px-3 text-sm text-text focus-ring"
              >
                <option value="imap">IMAP Mailbox</option>
                <option value="slack">Slack Channel</option>
                <option value="whatsapp">WhatsApp Bridge</option>
                <option value="email_forward">Inbound Forward</option>
              </select>
            </div>
            <Input
              id="ch-label"
              name="label"
              type="text"
              label="Label"
              required
              placeholder="Client Support"
            />
            <Input
              id="ch-address"
              name="address"
              type="text"
              label="Address or channel handle"
              placeholder="support@company.com"
            />
            <Button type="submit" variant="primary" size="md">
              Register channel
            </Button>
          </form>
        </section>
      </div>
    </WorkspaceShell>
  );
}
