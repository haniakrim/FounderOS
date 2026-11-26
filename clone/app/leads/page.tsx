import { requireWorkspaceSession } from "@/lib/server-session";
import { listBuildRequests } from "@/lib/data";
import { WorkspaceShell } from "@/components/ui/WorkspaceShell";
import { LeadStatusSelect, type LeadStatus } from "@/components/ui/LeadStatusSelect";

function formatDate(sec: number): string {
  return new Date(sec * 1000).toLocaleDateString();
}

export default function LeadsPage() {
  const session = requireWorkspaceSession("/leads");

  let requests: Awaited<ReturnType<typeof listBuildRequests>> | null = null;
  let restricted = false;
  try {
    requests = listBuildRequests(session);
  } catch {
    restricted = true;
  }

  return (
    <WorkspaceShell
      session={session}
      currentPath="/leads"
      title="Build requests"
      subtitle="Intake leads from the /pricing build-out form. Owner-visible."
    >
      {restricted ? (
        <p className="text-sm text-muted">
          Only the workspace owner can see build requests.
        </p>
      ) : !requests || requests.length === 0 ? (
        <p className="text-sm text-muted">
          No build requests yet. Leads arrive when someone submits the form on /pricing.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface shadow-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted">
                <th scope="col" className="px-4 py-3">
                  Who
                </th>
                <th scope="col" className="px-4 py-3">
                  Company
                </th>
                <th scope="col" className="px-4 py-3">
                  Team size
                </th>
                <th scope="col" className="px-4 py-3">
                  Note
                </th>
                <th scope="col" className="px-4 py-3">
                  Received
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {requests.map((lead) => (
                <tr key={lead.id} className="border-b border-border last:border-b-0">
                  <td className="px-4 py-3">
                    <div className="text-text">{lead.name}</div>
                    <div className="text-xs text-muted">{lead.email}</div>
                  </td>
                  <td className="px-4 py-3 text-text">{lead.companyName}</td>
                  <td className="px-4 py-3 text-muted">{lead.teamSize}</td>
                  <td className="max-w-[280px] px-4 py-3 text-muted">{lead.note || "—"}</td>
                  <td className="px-4 py-3 text-muted">{formatDate(lead.createdAt)}</td>
                  <td className="px-4 py-3">
                    <LeadStatusSelect id={lead.id} status={lead.status as LeadStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </WorkspaceShell>
  );
}
