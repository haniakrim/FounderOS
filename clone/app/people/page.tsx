import { inviteMemberAction, listCompanyRoster } from "@/lib/governance";
import { requireWorkspaceSession } from "@/lib/server-session";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";

export default function PeoplePage() {
  const session = requireWorkspaceSession("/people");
  const roster = listCompanyRoster(session);

  return (
    <WorkspaceShell
      session={session}
      currentPath="/people"
      title="People, roles & caps"
      subtitle="Invite teammates on flat workspace pricing — assign owner, admin, or member permissions with individual monthly caps."
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <section
          aria-labelledby="roster-table-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card lg:col-span-2"
        >
          <h2 id="roster-table-heading" className="text-lg font-semibold text-text">
            Workspace members ({roster.length})
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase text-muted">
                  <th className="pb-2 pr-4">Email</th>
                  <th className="pb-2 pr-4">Role</th>
                  <th className="pb-2 pr-4">Monthly cap</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {roster.map((member) => (
                  <tr key={member.id}>
                    <td className="py-3 pr-4 font-medium text-text">{member.email}</td>
                    <td className="py-3 pr-4 capitalize text-muted">{member.role}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-muted">
                      ${(member.monthlyCapCents / 100).toFixed(0)} / mo
                    </td>
                    <td className="py-3">
                      <StatusBadge
                        variant={member.status === "active" ? "running" : "pending"}
                        label={member.status === "active" ? "Active" : "Invited"}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section
          aria-labelledby="invite-heading"
          className="rounded-lg border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="invite-heading" className="text-lg font-semibold text-text">
            Invite teammate
          </h2>
          <p className="mt-1 text-xs text-muted">
            Adding teammates never triggers per-seat surcharges.
          </p>
          <form action={inviteMemberAction} className="mt-4 flex flex-col gap-4">
            <Input
              id="invite-email"
              name="email"
              type="email"
              label="Teammate email"
              required
              placeholder="teammate@company.com"
            />
            <div className="flex flex-col gap-1">
              <label htmlFor="invite-role" className="text-sm font-medium text-text">
                Role
              </label>
              <select
                id="invite-role"
                name="role"
                defaultValue="member"
                className="h-10 rounded-md border border-border-input bg-bg px-3 text-sm text-text focus-ring"
              >
                <option value="member">Member (read & draft)</option>
                <option value="admin">Admin (approve runs & manage agents)</option>
              </select>
            </div>
            <Input
              id="invite-cap"
              name="capDollars"
              type="number"
              label="Monthly spending cap (USD)"
              defaultValue="25"
              min={5}
            />
            <Button type="submit" variant="primary" size="md">
              Send workspace invite
            </Button>
          </form>
        </section>
      </div>
    </WorkspaceShell>
  );
}
