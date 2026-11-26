import { NextResponse, type NextRequest } from "next/server";
import {
  exportCompanyWorkspaceBundle,
  listCompanyDeals,
  listCompanyFinanceEntries,
  listCompanyInboxMessages,
  listCompanyKnowledge,
  listCompanyRuns,
  listCompanyTasks,
} from "@/lib/data";
import { handleApiError, readRequestSession } from "@/lib/api-helpers";

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsv(headers: string[], rows: Array<Record<string, unknown>>): string {
  const lines = [headers.join(",")];
  for (const row of rows) {
    lines.push(headers.map((h) => escapeCsvCell(row[h])).join(","));
  }
  return lines.join("\n") + "\n";
}

export async function GET(req: NextRequest) {
  try {
    const session = readRequestSession(req);
    const format = req.nextUrl.searchParams.get("format") ?? "json";
    const table = req.nextUrl.searchParams.get("table") ?? "deals";

    if (format === "csv") {
      let csv = "";
      let filename = `${table}-export.csv`;

      if (table === "deals") {
        const rows = listCompanyDeals(session).map((d) => ({
          id: d.id,
          name: d.name,
          stage: d.stage,
          contact_email: d.contactEmail,
          value_cents: d.valueCents,
          currency: d.currency,
          notes: d.notes,
          updated_at: d.updatedAt,
        }));
        csv = toCsv(
          ["id", "name", "stage", "contact_email", "value_cents", "currency", "notes", "updated_at"],
          rows
        );
      } else if (table === "tasks") {
        const rows = listCompanyTasks(session).map((t) => ({
          id: t.id,
          title: t.title,
          status: t.status,
          lane_id: t.laneId,
          lane_name: t.laneName ?? null,
          due_at: t.dueAt,
        }));
        csv = toCsv(["id", "title", "status", "lane_id", "lane_name", "due_at"], rows);
      } else if (table === "inbox") {
        const rows = listCompanyInboxMessages(session).map((m) => ({
          id: m.id,
          channel_id: m.channelId,
          channel_label: m.channelLabel ?? null,
          from_addr: m.fromAddr,
          subject: m.subject,
          snippet: m.snippet,
          received_at: m.receivedAt,
          read: m.read ? 1 : 0,
          priority: m.priority ? 1 : 0,
        }));
        csv = toCsv(
          [
            "id",
            "channel_id",
            "channel_label",
            "from_addr",
            "subject",
            "snippet",
            "received_at",
            "read",
            "priority",
          ],
          rows
        );
      } else if (table === "finance") {
        const rows = listCompanyFinanceEntries(session).map((f) => ({
          id: f.id,
          source: f.source,
          kind: f.kind,
          amount_cents: f.amountCents,
          currency: f.currency,
          occurred_at: f.occurredAt,
          memo: f.memo,
        }));
        csv = toCsv(
          ["id", "source", "kind", "amount_cents", "currency", "occurred_at", "memo"],
          rows
        );
      } else if (table === "knowledge") {
        const rows = listCompanyKnowledge(session).map((k) => ({
          id: k.id,
          source: k.source,
          title: k.title,
          body: k.body,
          tags: k.tags.join(";"),
          created_at: k.createdAt,
        }));
        csv = toCsv(["id", "source", "title", "body", "tags", "created_at"], rows);
      } else {
        filename = "runs-export.csv";
        const rows = listCompanyRuns(session, 100).map((r) => ({
          id: r.id,
          agent_id: r.agentId,
          agent_name: r.agentName ?? null,
          status: r.status,
          dry_run: r.dryRun ? 1 : 0,
          requires_approval: r.requiresApproval ? 1 : 0,
          steps_used: r.stepsUsed,
          created_at: r.createdAt,
        }));
        csv = toCsv(
          [
            "id",
            "agent_id",
            "agent_name",
            "status",
            "dry_run",
            "requires_approval",
            "steps_used",
            "created_at",
          ],
          rows
        );
      }

      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    const bundle = exportCompanyWorkspaceBundle(session);
    return new NextResponse(JSON.stringify(bundle, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="matchco-workspace-export.json"',
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
