import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { readServerSession } from "./auth";
import { authorize, type AuthPrincipal } from "./authz";
import { AccessError, startCompanyAgentRun } from "./data";
import { getDb } from "./db";

export interface CompanyLimits {
  companyId: string;
  perRunLimitCents: number;
  dailyAgentCapCents: number;
  monthlyBudgetCents: number;
  allowExternalWrites: boolean;
  allowScheduledRuns: boolean;
}

export interface TeamRosterEntry {
  id: string;
  email: string;
  role: "owner" | "admin" | "member";
  monthlyCapCents: number;
  status: "active" | "invited" | "revoked";
}

export interface SavedWorkflow {
  id: string;
  companyId: string;
  agentId: string | null;
  agentName: string | null;
  name: string;
  prompt: string;
  schedule: "manual" | "daily" | "weekly";
  lastRunAt: number | null;
}

export interface AuditEvent {
  id: string;
  companyId: string;
  actor: string;
  kind: string;
  summary: string;
  createdAt: number;
}

function mustAuth(
  principal: AuthPrincipal | null,
  action: Parameters<typeof authorize>[1]
): string {
  const res = authorize(principal, action);
  if (!res.ok) throw new AccessError(res.status, res.error);
  return res.companyId;
}

export function recordAuditEvent(
  companyId: string,
  actor: string,
  kind: string,
  summary: string
): void {
  getDb()
    .prepare(
      `insert into audit_events (id, company_id, actor, kind, summary)
       values (?, ?, ?, ?, ?)`
    )
    .run(`aud_${crypto.randomUUID()}`, companyId, actor, kind, summary);
}

export function getCompanyLimits(principal: AuthPrincipal | null): CompanyLimits {
  const companyId = mustAuth(principal, "read");
  const db = getDb();
  db.prepare(
    "insert into company_limits (company_id) values (?) on conflict(company_id) do nothing"
  ).run(companyId);

  const row = db
    .prepare(
      `select company_id as companyId,
              per_run_limit_cents as perRunLimitCents,
              daily_agent_cap_cents as dailyAgentCapCents,
              monthly_budget_cents as monthlyBudgetCents,
              allow_external_writes as allowExternalWrites,
              allow_scheduled_runs as allowScheduledRuns
         from company_limits where company_id = ?`
    )
    .get(companyId) as {
    companyId: string;
    perRunLimitCents: number;
    dailyAgentCapCents: number;
    monthlyBudgetCents: number;
    allowExternalWrites: number;
    allowScheduledRuns: number;
  };

  return {
    ...row,
    allowExternalWrites: Boolean(row.allowExternalWrites),
    allowScheduledRuns: Boolean(row.allowScheduledRuns),
  };
}

export function updateCompanyLimits(
  principal: AuthPrincipal | null,
  patch: {
    perRunLimitCents?: number;
    dailyAgentCapCents?: number;
    monthlyBudgetCents?: number;
    allowExternalWrites?: boolean;
    allowScheduledRuns?: boolean;
  }
): CompanyLimits {
  const companyId = mustAuth(principal, "manage_agents");
  const current = getCompanyLimits(principal);
  const next = {
    perRunLimitCents: patch.perRunLimitCents ?? current.perRunLimitCents,
    dailyAgentCapCents: patch.dailyAgentCapCents ?? current.dailyAgentCapCents,
    monthlyBudgetCents: patch.monthlyBudgetCents ?? current.monthlyBudgetCents,
    allowExternalWrites: patch.allowExternalWrites ?? current.allowExternalWrites,
    allowScheduledRuns: patch.allowScheduledRuns ?? current.allowScheduledRuns,
  };

  getDb()
    .prepare(
      `update company_limits
          set per_run_limit_cents = ?,
              daily_agent_cap_cents = ?,
              monthly_budget_cents = ?,
              allow_external_writes = ?,
              allow_scheduled_runs = ?,
              updated_at = unixepoch()
        where company_id = ?`
    )
    .run(
      next.perRunLimitCents,
      next.dailyAgentCapCents,
      next.monthlyBudgetCents,
      next.allowExternalWrites ? 1 : 0,
      next.allowScheduledRuns ? 1 : 0,
      companyId
    );

  recordAuditEvent(
    companyId,
    principal?.email ?? "operator",
    "limits",
    `Updated run cap ($${(next.perRunLimitCents / 100).toFixed(2)}) and daily cap ($${(
      next.dailyAgentCapCents / 100
    ).toFixed(2)}).`
  );
  return { companyId, ...next };
}

export function listCompanyRoster(principal: AuthPrincipal | null): TeamRosterEntry[] {
  const companyId = mustAuth(principal, "read");
  const db = getDb();
  const operators = db
    .prepare(
      `select id, email, role
         from operators where company_id = ? order by created_at asc`
    )
    .all(companyId) as Array<{ id: string; email: string; role: TeamRosterEntry["role"] }>;

  const invites = db
    .prepare(
      `select id, email, role, monthly_cap_cents as monthlyCapCents, status
         from team_invites where company_id = ? order by created_at desc`
    )
    .all(companyId) as TeamRosterEntry[];

  const limits = getCompanyLimits(principal);
  const activeMembers: TeamRosterEntry[] = operators.map((op) => ({
    id: op.id,
    email: op.email,
    role: op.role,
    monthlyCapCents: limits.monthlyBudgetCents,
    status: "active",
  }));

  return [...activeMembers, ...invites];
}

export function inviteTeamMember(
  principal: AuthPrincipal | null,
  input: { email: string; role: "admin" | "member"; monthlyCapCents: number }
): void {
  const companyId = mustAuth(principal, "manage_agents");
  const email = input.email.trim().toLowerCase();
  getDb()
    .prepare(
      `insert into team_invites (id, company_id, email, role, monthly_cap_cents, status)
       values (?, ?, ?, ?, ?, 'invited')
       on conflict(company_id, email) do update set
         role = excluded.role,
         monthly_cap_cents = excluded.monthly_cap_cents,
         status = 'invited'`
    )
    .run(`inv_${crypto.randomUUID()}`, companyId, email, input.role, input.monthlyCapCents);

  recordAuditEvent(
    companyId,
    principal?.email ?? "operator",
    "people",
    `Invited ${email} as ${input.role} with $${(input.monthlyCapCents / 100).toFixed(0)}/mo cap.`
  );
}

export function listCompanyWorkflows(principal: AuthPrincipal | null): SavedWorkflow[] {
  const companyId = mustAuth(principal, "read");
  return getDb()
    .prepare(
      `select w.id, w.company_id as companyId, w.agent_id as agentId,
              a.name as agentName, w.name, w.prompt, w.schedule,
              w.last_run_at as lastRunAt
         from saved_workflows w
         left join agents a on a.id = w.agent_id
        where w.company_id = ?
        order by w.created_at desc`
    )
    .all(companyId) as SavedWorkflow[];
}

export function createCompanyWorkflow(
  principal: AuthPrincipal | null,
  input: {
    name: string;
    agentId: string | null;
    prompt: string;
    schedule: "manual" | "daily" | "weekly";
  }
): SavedWorkflow {
  const companyId = mustAuth(principal, "write");
  const id = `wf_${crypto.randomUUID()}`;
  getDb()
    .prepare(
      `insert into saved_workflows (id, company_id, agent_id, name, prompt, schedule)
       values (?, ?, ?, ?, ?, ?)`
    )
    .run(id, companyId, input.agentId, input.name.trim(), input.prompt.trim(), input.schedule);

  recordAuditEvent(
    companyId,
    principal?.email ?? "operator",
    "workflow",
    `Created workflow "${input.name.trim()}" (${input.schedule}).`
  );
  return {
    id,
    companyId,
    agentId: input.agentId,
    agentName: null,
    name: input.name.trim(),
    prompt: input.prompt.trim(),
    schedule: input.schedule,
    lastRunAt: null,
  };
}

export function triggerSavedWorkflow(principal: AuthPrincipal | null, workflowId: string): void {
  const companyId = mustAuth(principal, "write");
  const db = getDb();
  const wf = db
    .prepare(
      "select id, company_id as companyId, agent_id as agentId, name from saved_workflows where id = ?"
    )
    .get(workflowId) as
    | { id: string; companyId: string; agentId: string | null; name: string }
    | undefined;
  if (!wf || wf.companyId !== companyId) {
    throw new AccessError(404, "Workflow not found.");
  }
  if (wf.agentId) {
    startCompanyAgentRun(principal, wf.agentId);
  }
  db.prepare("update saved_workflows set last_run_at = unixepoch() where id = ?").run(wf.id);
  recordAuditEvent(
    companyId,
    principal?.email ?? "operator",
    "workflow",
    `Ran workflow "${wf.name}".`
  );
}

export function listCompanyAuditEvents(
  principal: AuthPrincipal | null,
  kindFilter?: string
): AuditEvent[] {
  const companyId = mustAuth(principal, "read");
  const db = getDb();
  const count = (
    db
      .prepare("select count(*) as cnt from audit_events where company_id = ?")
      .get(companyId) as { cnt: number }
  ).cnt;

  if (count === 0) {
    recordAuditEvent(
      companyId,
      principal?.email ?? "operator",
      "workspace",
      "Provisioned company workspace and initialized approval limits."
    );
  }

  if (kindFilter && kindFilter !== "all") {
    return db
      .prepare(
        `select id, company_id as companyId, actor, kind, summary, created_at as createdAt
           from audit_events
          where company_id = ? and kind = ?
          order by created_at desc limit 50`
      )
      .all(companyId, kindFilter) as AuditEvent[];
  }

  return db
    .prepare(
      `select id, company_id as companyId, actor, kind, summary, created_at as createdAt
         from audit_events
        where company_id = ?
        order by created_at desc limit 50`
    )
    .all(companyId) as AuditEvent[];
}

// --- Server Actions for Governance Screens ---

export async function saveLimitsAction(formData: FormData): Promise<void> {
  "use server";
  const session = readServerSession();
  if (!session) return;
  const perRunDollars = Math.max(1, Number(formData.get("perRunDollars") ?? 5) || 5);
  const dailyDollars = Math.max(1, Number(formData.get("dailyDollars") ?? 20) || 20);
  const monthlyDollars = Math.max(5, Number(formData.get("monthlyDollars") ?? 50) || 50);
  const allowExternalWrites = formData.get("allowExternalWrites") === "on";
  const allowScheduledRuns = formData.get("allowScheduledRuns") === "on";

  updateCompanyLimits(session, {
    perRunLimitCents: Math.round(perRunDollars * 100),
    dailyAgentCapCents: Math.round(dailyDollars * 100),
    monthlyBudgetCents: Math.round(monthlyDollars * 100),
    allowExternalWrites,
    allowScheduledRuns,
  });
  revalidatePath("/approvals");
  revalidatePath("/people");
  revalidatePath("/timeline");
}

export async function inviteMemberAction(formData: FormData): Promise<void> {
  "use server";
  const session = readServerSession();
  if (!session) return;
  const email = String(formData.get("email") ?? "").trim();
  const role = formData.get("role") === "admin" ? "admin" : "member";
  const capDollars = Math.max(5, Number(formData.get("capDollars") ?? 25) || 25);
  if (email) {
    inviteTeamMember(session, {
      email,
      role,
      monthlyCapCents: Math.round(capDollars * 100),
    });
  }
  revalidatePath("/people");
  revalidatePath("/timeline");
}

export async function createWorkflowAction(formData: FormData): Promise<void> {
  "use server";
  const session = readServerSession();
  if (!session) return;
  const name = String(formData.get("name") ?? "").trim();
  const prompt = String(formData.get("prompt") ?? "").trim();
  const agentId = String(formData.get("agentId") ?? "").trim() || null;
  const schedRaw = String(formData.get("schedule") ?? "manual");
  const schedule = (
    ["manual", "daily", "weekly"].includes(schedRaw) ? schedRaw : "manual"
  ) as "manual" | "daily" | "weekly";
  if (name) {
    createCompanyWorkflow(session, { name, prompt, agentId, schedule });
  }
  revalidatePath("/workflows");
  revalidatePath("/timeline");
}

export async function runWorkflowAction(formData: FormData): Promise<void> {
  "use server";
  const session = readServerSession();
  if (!session) return;
  const workflowId = String(formData.get("workflowId") ?? "").trim();
  if (workflowId) {
    triggerSavedWorkflow(session, workflowId);
  }
  revalidatePath("/workflows");
  revalidatePath("/dashboard");
  revalidatePath("/agents");
  revalidatePath("/approvals");
  revalidatePath("/timeline");
}
