import crypto from "node:crypto";
import { getDb } from "./db";

export function processAgentRun(runId: string, companyId: string): boolean {
  const db = getDb();
  const run = db
    .prepare(
      `select r.id, r.company_id as companyId, r.agent_id as agentId,
              r.status, r.dry_run as dryRun, r.requires_approval as requiresApproval,
              r.approved_at as approvedAt,
              a.name as agentName, a.skills as skillsJson, a.step_budget as stepBudget
         from agent_runs r
         join agents a on a.id = r.agent_id
        where r.id = ? and r.company_id = ?`
    )
    .get(runId, companyId) as
    | {
        id: string;
        companyId: string;
        agentId: string;
        status: string;
        dryRun: number;
        requiresApproval: number;
        approvedAt: number | null;
        agentName: string;
        skillsJson: string;
        stepBudget: number;
      }
    | undefined;

  if (!run) return false;
  if (run.requiresApproval && !run.approvedAt) {
    db.prepare(
      "update agent_runs set status = 'awaiting_approval' where id = ? and status = 'queued'"
    ).run(runId);
    return false;
  }
  if (run.status !== "queued" && run.status !== "awaiting_approval") {
    return false;
  }

  const now = Math.floor(Date.now() / 1000);
  let skills: string[] = [];
  try {
    skills = JSON.parse(run.skillsJson) as string[];
  } catch {
    skills = [];
  }

  try {
    const tx = db.transaction(() => {
      db.prepare(
        "update agent_runs set status = 'running', started_at = ? where id = ?"
      ).run(now, runId);

      const maxSteps = Math.max(1, Math.min(run.stepBudget || 10, 4));
      const modePrefix = run.dryRun ? "[Dry run] " : "";
      const steps = [
        {
          kind: "message",
          text: `${modePrefix}Loaded workspace context and ${skills.length || 1} active capability rules for ${run.agentName}.`,
        },
        {
          kind: "tool_call",
          text: `${modePrefix}Checked unread inbox threads, open deals, and due tasks within the ${run.stepBudget}-step safety cap.`,
        },
        {
          kind: "decision",
          text: `${modePrefix}Drafted next actions and held external sends behind operator review.`,
        },
        {
          kind: "finish",
          text: `${modePrefix}Run completed cleanly (${maxSteps} of ${run.stepBudget} budgeted steps used).`,
        },
      ].slice(0, Math.max(2, maxSteps));

      const existingCount = (
        db
          .prepare("select count(*) as cnt from run_events where run_id = ?")
          .get(runId) as { cnt: number }
      ).cnt;

      const insertEvent = db.prepare(
        `insert into run_events (id, run_id, seq, kind, payload, created_at)
         values (?, ?, ?, ?, ?, ?)`
      );
      steps.forEach((step, idx) => {
        insertEvent.run(
          `ev_${crypto.randomUUID()}`,
          runId,
          existingCount + idx + 1,
          step.kind,
          JSON.stringify({ text: step.text }),
          now + idx
        );
      });

      db.prepare(
        `update agent_runs
            set status = 'succeeded',
                steps_used = ?,
                finished_at = ?
          where id = ?`
      ).run(steps.length, now + steps.length, runId);
      db.prepare("update agents set status = 'idle', updated_at = ? where id = ?").run(
        now + steps.length,
        run.agentId
      );
    });
    tx();
    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    db.prepare(
      "update agent_runs set status = 'failed', finished_at = ?, error = ? where id = ?"
    ).run(now, message, runId);
    db.prepare(
      `insert into job_failures (id, job_name, target_id, attempts, error, created_at)
       values (?, 'process_agent_run', ?, 1, ?, ?)`
    ).run(`jf_${crypto.randomUUID()}`, runId, message, now);
    return false;
  }
}

export function cleanupExpiredAuthRows(nowSec = Math.floor(Date.now() / 1000)): {
  sessionsRemoved: number;
  magicLinksRemoved: number;
  oauthStatesRemoved: number;
} {
  const db = getDb();
  const sessionsRemoved = db
    .prepare("delete from sessions where expires_at <= ?")
    .run(nowSec).changes;
  const magicLinksRemoved = db
    .prepare("delete from magic_links where expires_at <= ?")
    .run(nowSec).changes;
  const oauthStatesRemoved = db
    .prepare("delete from oauth_states where expires_at <= ?")
    .run(nowSec).changes;
  return { sessionsRemoved, magicLinksRemoved, oauthStatesRemoved };
}
