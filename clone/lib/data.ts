import crypto from "node:crypto";
import { getDb } from "./db";
import { authorize, type AuthPrincipal } from "./authz";
import { processAgentRun } from "./jobs";

export interface Company {
  id: string;
  name: string;
  slug: string;
  plan: "free" | "pro" | "business";
}

export interface Operator {
  id: string;
  email: string;
  role: "owner" | "admin" | "member";
}

export type AgentStatus = "idle" | "running" | "paused" | "disabled";
export type ApprovalMode = "auto" | "review" | "dry_run";

export interface Agent {
  id: string;
  companyId: string;
  name: string;
  kind: "assistant" | "monitor" | "outbound" | "custom";
  skills: string[];
  instructions: string;
  approvalMode: ApprovalMode;
  stepBudget: number;
  status: AgentStatus;
}

export type RunStatus =
  | "queued"
  | "awaiting_approval"
  | "running"
  | "succeeded"
  | "failed"
  | "cancelled";

export interface Run {
  id: string;
  companyId: string;
  agentId: string;
  agentName?: string;
  laneId: string | null;
  status: RunStatus;
  dryRun: boolean;
  requiresApproval: boolean;
  approvedAt: number | null;
  stepsUsed: number;
  startedAt: number | null;
  finishedAt: number | null;
  error: string | null;
  createdAt: number;
}

export type RunEventKind =
  "message" | "tool_call" | "decision" | "error" | "finish";

export interface RunEvent {
  id: string;
  runId: string;
  seq: number;
  kind: RunEventKind;
  text: string;
  at: number;
}

export interface TaskLane {
  id: string;
  companyId: string;
  name: string;
  sort: number;
}

export interface InboxChannel {
  id: string;
  companyId: string;
  kind: "imap" | "slack" | "whatsapp" | "email_forward";
  label: string;
  address: string | null;
  status: "not_configured" | "connected" | "error";
  lastSyncAt: number | null;
}

export interface InboxMessage {
  id: string;
  companyId: string;
  channelId: string;
  channelLabel?: string;
  channelKind?: string;
  externalId: string;
  subject: string | null;
  snippet: string;
  fromAddr: string | null;
  receivedAt: number;
  read: boolean;
  priority: boolean;
}

export interface Deal {
  id: string;
  companyId: string;
  name: string;
  stage: "lead" | "qualified" | "proposal" | "client" | "lost";
  contactEmail: string | null;
  valueCents: number;
  currency: string;
  notes: string | null;
  updatedAt: number;
}

export interface TaskItem {
  id: string;
  companyId: string;
  laneId: string | null;
  laneName?: string | null;
  title: string;
  status: "todo" | "doing" | "in_review" | "done";
  dueAt: number | null;
  sort: number;
}

export interface SocialAccount {
  id: string;
  companyId: string;
  platform: string;
  handle: string;
  status: "not_configured" | "connected" | "error";
}

export interface Campaign {
  id: string;
  companyId: string;
  name: string;
  channel: string;
  status: "draft" | "live" | "done" | "paused";
  createdAt: number;
}

export interface BrandDeal {
  id: string;
  companyId: string;
  brand: string;
  stage: "outreach" | "negotiating" | "signed" | "delivered" | "paid";
  valueCents: number;
  currency: string;
}

export interface ContentItem {
  id: string;
  companyId: string;
  kind: "post" | "script" | "asset";
  title: string;
  body: string;
  status: "idea" | "draft" | "review" | "published";
  campaignId: string | null;
}

export interface FinanceEntry {
  id: string;
  companyId: string;
  source: "stripe" | "paypal" | "manual";
  externalId: string | null;
  kind: "charge" | "payout" | "refund" | "fee" | "manual";
  amountCents: number;
  currency: string;
  occurredAt: number;
  memo: string | null;
}

export interface KnowledgeItem {
  id: string;
  companyId: string;
  source: "operator" | "agent" | "document";
  title: string;
  body: string;
  tags: string[];
  createdAt: number;
}

export interface IntegrationRecord {
  id: string;
  companyId: string;
  key: string;
  status: "not_configured" | "connected" | "error";
  envConfigured: boolean;
}

export interface SubscriptionRecord {
  companyId: string;
  plan: "free" | "pro" | "business";
  status: "free" | "trialing" | "active" | "past_due" | "canceled";
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: number | null;
  stripeConfigured: boolean;
}

export class AccessError extends Error {
  status: 401 | 403 | 404 | 409;
  constructor(status: 401 | 403 | 404 | 409, message: string) {
    super(message);
    this.status = status;
  }
}

function requireAuth(
  principal: AuthPrincipal | null,
  action: Parameters<typeof authorize>[1],
  resourceCompanyId?: string | null,
): string {
  const decision = authorize(principal, action, resourceCompanyId);
  if (!decision.ok) {
    throw new AccessError(decision.status, decision.error);
  }
  return decision.companyId;
}

function parseJsonArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function isEnvConnectorConfigured(key: string): boolean {
  switch (key) {
    case "imap":
      return Boolean(
        process.env.IMAP_HOST?.trim() &&
        process.env.IMAP_USER?.trim() &&
        process.env.IMAP_PASS?.trim(),
      );
    case "slack":
      return Boolean(process.env.SLACK_BOT_TOKEN?.trim());
    case "stripe":
      return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
    case "paypal":
      return Boolean(
        process.env.PAYPAL_CLIENT_ID?.trim() &&
        process.env.PAYPAL_CLIENT_SECRET?.trim(),
      );
    case "notion":
      return Boolean(process.env.NOTION_API_KEY?.trim());
    case "resend":
      return Boolean(
        process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim(),
      );
    default:
      return false;
  }
}

// --- Agents & Runs ----------------------------------------------------------

export function listCompanyAgents(principal: AuthPrincipal | null): Agent[] {
  const companyId = requireAuth(principal, "read");
  const db = getDb();
  const rows = db
    .prepare(
      `select a.id, a.company_id as companyId, a.name, a.kind, a.skills,
              a.instructions, a.approval_mode as approvalMode, a.step_budget as stepBudget,
              a.status,
              exists(
                select 1 from agent_runs r
                 where r.agent_id = a.id
                   and r.status in ('queued','awaiting_approval','running')
              ) as hasActiveRun
         from agents a
        where a.company_id = ?
        order by a.created_at asc, a.name asc`,
    )
    .all(companyId) as Array<{
    id: string;
    companyId: string;
    name: string;
    kind: Agent["kind"];
    skills: string;
    instructions: string;
    approvalMode: ApprovalMode;
    stepBudget: number;
    status: AgentStatus;
    hasActiveRun: number;
  }>;

  return rows.map((row) => ({
    id: row.id,
    companyId: row.companyId,
    name: row.name,
    kind: row.kind,
    skills: parseJsonArray(row.skills),
    instructions: row.instructions,
    approvalMode: row.approvalMode,
    stepBudget: row.stepBudget,
    status: row.hasActiveRun ? "running" : row.status,
  }));
}

export function createCompanyAgent(
  principal: AuthPrincipal | null,
  input: {
    name: string;
    kind: Agent["kind"];
    skills: string[];
    instructions?: string;
    approvalMode?: ApprovalMode;
    stepBudget?: number;
  },
): Agent {
  const companyId = requireAuth(principal, "manage_agents");
  const db = getDb();
  const id = `ag_${crypto.randomUUID()}`;
  const approvalMode = input.approvalMode ?? "review";
  const stepBudget = input.stepBudget ?? 10;
  db.prepare(
    `insert into agents (id, company_id, name, kind, skills, instructions, approval_mode, step_budget, status)
     values (?, ?, ?, ?, ?, ?, ?, ?, 'idle')`,
  ).run(
    id,
    companyId,
    input.name.trim(),
    input.kind,
    JSON.stringify(input.skills),
    input.instructions?.trim() ?? "",
    approvalMode,
    stepBudget,
  );
  return {
    id,
    companyId,
    name: input.name.trim(),
    kind: input.kind,
    skills: input.skills,
    instructions: input.instructions?.trim() ?? "",
    approvalMode,
    stepBudget,
    status: "idle",
  };
}

export function startCompanyAgentRun(
  principal: AuthPrincipal | null,
  agentId: string,
  options: { laneId?: string; dryRun?: boolean } = {},
): { run: Run; alreadyActive: boolean } {
  const companyId = requireAuth(principal, "write");
  const db = getDb();

  const agentOwner = db
    .prepare(
      `select id, company_id as companyId, name, approval_mode as approvalMode
         from agents where id = ?`,
    )
    .get(agentId) as
    | {
        id: string;
        companyId: string;
        name: string;
        approvalMode: ApprovalMode;
      }
    | undefined;

  if (!agentOwner) {
    throw new AccessError(404, "Resource not found.");
  }
  requireAuth(principal, "write", agentOwner.companyId);

  const existingActive = db
    .prepare(
      `select id from agent_runs
        where agent_id = ? and status in ('queued','awaiting_approval','running')`,
    )
    .get(agentId) as { id: string } | undefined;

  if (existingActive) {
    const { run } = getCompanyRunWithEvents(principal, existingActive.id);
    return { run, alreadyActive: true };
  }

  const runId = `run_${crypto.randomUUID()}`;
  const dryRun =
    options.dryRun || agentOwner.approvalMode === "dry_run" ? 1 : 0;
  const requiresApproval =
    !dryRun && agentOwner.approvalMode === "review" ? 1 : 0;
  const initialStatus: RunStatus = requiresApproval
    ? "awaiting_approval"
    : "queued";
  const now = Math.floor(Date.now() / 1000);

  db.prepare(
    `insert into agent_runs
      (id, company_id, agent_id, lane_id, status, dry_run, requires_approval, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    runId,
    companyId,
    agentId,
    options.laneId ?? null,
    initialStatus,
    dryRun,
    requiresApproval,
    now,
  );

  if (requiresApproval) {
    db.prepare(
      `insert into run_events (id, run_id, seq, kind, payload, created_at)
       values (?, ?, 1, 'decision', ?, ?)`,
    ).run(
      `ev_${crypto.randomUUID()}`,
      runId,
      JSON.stringify({
        text: "Paused at approval gate: review and approve before external actions execute.",
      }),
      now,
    );
  } else {
    processAgentRun(runId, companyId);
  }

  const { run } = getCompanyRunWithEvents(principal, runId);
  return { run, alreadyActive: false };
}

export function approveCompanyAgentRun(
  principal: AuthPrincipal | null,
  runId: string,
): Run {
  const db = getDb();
  const row = db
    .prepare("select id, company_id as companyId from agent_runs where id = ?")
    .get(runId) as { id: string; companyId: string } | undefined;
  if (!row) throw new AccessError(404, "Resource not found.");
  const companyId = requireAuth(principal, "manage_agents", row.companyId);

  const now = Math.floor(Date.now() / 1000);
  db.prepare(
    `update agent_runs
        set approved_at = ?, status = 'queued'
      where id = ? and company_id = ? and status = 'awaiting_approval'`,
  ).run(now, runId, companyId);

  processAgentRun(runId, companyId);
  return getCompanyRunWithEvents(principal, runId).run;
}

export function cancelCompanyAgentRun(
  principal: AuthPrincipal | null,
  runId: string,
): Run {
  const db = getDb();
  const row = db
    .prepare("select id, company_id as companyId from agent_runs where id = ?")
    .get(runId) as { id: string; companyId: string } | undefined;
  if (!row) throw new AccessError(404, "Resource not found.");
  const companyId = requireAuth(principal, "write", row.companyId);

  const now = Math.floor(Date.now() / 1000);
  db.prepare(
    `update agent_runs
        set status = 'cancelled', finished_at = ?
      where id = ? and company_id = ? and status in ('queued','awaiting_approval')`,
  ).run(now, runId, companyId);
  return getCompanyRunWithEvents(principal, runId).run;
}

function mapRunRow(row: Record<string, unknown>): Run {
  return {
    id: String(row.id),
    companyId: String(row.companyId),
    agentId: String(row.agentId),
    agentName: row.agentName ? String(row.agentName) : undefined,
    laneId: row.laneId ? String(row.laneId) : null,
    status: row.status as RunStatus,
    dryRun: Boolean(row.dryRun),
    requiresApproval: Boolean(row.requiresApproval),
    approvedAt: typeof row.approvedAt === "number" ? row.approvedAt : null,
    stepsUsed: Number(row.stepsUsed ?? 0),
    startedAt: typeof row.startedAt === "number" ? row.startedAt : null,
    finishedAt: typeof row.finishedAt === "number" ? row.finishedAt : null,
    error: row.error ? String(row.error) : null,
    createdAt: Number(row.createdAt),
  };
}

export function listCompanyRuns(
  principal: AuthPrincipal | null,
  limit = 25,
): Run[] {
  const companyId = requireAuth(principal, "read");
  const db = getDb();
  const rows = db
    .prepare(
      `select r.id, r.company_id as companyId, r.agent_id as agentId,
              a.name as agentName, r.lane_id as laneId, r.status,
              r.dry_run as dryRun, r.requires_approval as requiresApproval,
              r.approved_at as approvedAt, r.steps_used as stepsUsed,
              r.started_at as startedAt, r.finished_at as finishedAt,
              r.error, r.created_at as createdAt
         from agent_runs r
         join agents a on a.id = r.agent_id
        where r.company_id = ?
        order by r.created_at desc, r.rowid desc
        limit ?`,
    )
    .all(companyId, limit) as Array<Record<string, unknown>>;
  return rows.map(mapRunRow);
}

export function getCompanyRunWithEvents(
  principal: AuthPrincipal | null,
  runId: string,
): { run: Run; events: RunEvent[] } {
  const db = getDb();
  const row = db
    .prepare(
      `select r.id, r.company_id as companyId, r.agent_id as agentId,
              a.name as agentName, r.lane_id as laneId, r.status,
              r.dry_run as dryRun, r.requires_approval as requiresApproval,
              r.approved_at as approvedAt, r.steps_used as stepsUsed,
              r.started_at as startedAt, r.finished_at as finishedAt,
              r.error, r.created_at as createdAt
         from agent_runs r
         join agents a on a.id = r.agent_id
        where r.id = ?`,
    )
    .get(runId) as Record<string, unknown> | undefined;

  if (!row) {
    throw new AccessError(404, "Resource not found.");
  }
  requireAuth(principal, "read", String(row.companyId));

  const eventRows = db
    .prepare(
      `select id, run_id as runId, seq, kind, payload, created_at as createdAt
         from run_events
        where run_id = ?
        order by seq asc`,
    )
    .all(runId) as Array<{
    id: string;
    runId: string;
    seq: number;
    kind: RunEventKind;
    payload: string;
    createdAt: number;
  }>;

  const events: RunEvent[] = eventRows.map((ev) => {
    let text = "";
    try {
      const parsed = JSON.parse(ev.payload) as { text?: string };
      text = parsed.text ?? ev.payload;
    } catch {
      text = ev.payload;
    }
    return {
      id: ev.id,
      runId: ev.runId,
      seq: ev.seq,
      kind: ev.kind,
      text,
      at: ev.createdAt,
    };
  });

  return { run: mapRunRow(row), events };
}

export function listCompanyLanes(principal: AuthPrincipal | null): TaskLane[] {
  const companyId = requireAuth(principal, "read");
  const db = getDb();
  return db
    .prepare(
      `select id, company_id as companyId, name, sort
         from task_lanes
        where company_id = ?
        order by sort asc, name asc`,
    )
    .all(companyId) as TaskLane[];
}

export function createCompanyLane(
  principal: AuthPrincipal | null,
  input: { name: string; sort?: number },
): TaskLane {
  const companyId = requireAuth(principal, "write");
  const db = getDb();
  const id = `lane_${crypto.randomUUID()}`;
  const sort = input.sort ?? 0;
  db.prepare(
    "insert into task_lanes (id, company_id, name, sort) values (?, ?, ?, ?)",
  ).run(id, companyId, input.name.trim(), sort);
  return { id, companyId, name: input.name.trim(), sort };
}

// --- Unified Inbox ----------------------------------------------------------

export function listCompanyInboxChannels(
  principal: AuthPrincipal | null,
): InboxChannel[] {
  const companyId = requireAuth(principal, "read");
  const db = getDb();
  const rows = db
    .prepare(
      `select id, company_id as companyId, kind, label, address, status, last_sync_at as lastSyncAt
         from inbox_channels
        where company_id = ?
        order by created_at asc`,
    )
    .all(companyId) as InboxChannel[];

  return rows.map((ch) => ({
    ...ch,
    status: isEnvConnectorConfigured(ch.kind) ? "connected" : ch.status,
  }));
}

export function createCompanyInboxChannel(
  principal: AuthPrincipal | null,
  input: { kind: InboxChannel["kind"]; label: string; address?: string },
): InboxChannel {
  const companyId = requireAuth(principal, "manage_integrations");
  const db = getDb();
  const id = `ch_${crypto.randomUUID()}`;
  const status = isEnvConnectorConfigured(input.kind)
    ? "connected"
    : "not_configured";
  db.prepare(
    `insert into inbox_channels (id, company_id, kind, label, address, status)
     values (?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    companyId,
    input.kind,
    input.label.trim(),
    input.address?.trim() || null,
    status,
  );
  return {
    id,
    companyId,
    kind: input.kind,
    label: input.label.trim(),
    address: input.address?.trim() || null,
    status,
    lastSyncAt: null,
  };
}

export function listCompanyInboxMessages(
  principal: AuthPrincipal | null,
  options: { unreadOnly?: boolean; channelId?: string } = {},
): InboxMessage[] {
  const companyId = requireAuth(principal, "read");
  const db = getDb();
  const clauses = ["m.company_id = ?"];
  const params: Array<string | number> = [companyId];
  if (options.unreadOnly) {
    clauses.push("m.read = 0");
  }
  if (options.channelId) {
    clauses.push("m.channel_id = ?");
    params.push(options.channelId);
  }
  const rows = db
    .prepare(
      `select m.id, m.company_id as companyId, m.channel_id as channelId,
              c.label as channelLabel, c.kind as channelKind,
              m.external_id as externalId, m.subject, m.snippet,
              m.from_addr as fromAddr, m.received_at as receivedAt,
              m.read, m.priority
         from inbox_messages m
         join inbox_channels c on c.id = m.channel_id
        where ${clauses.join(" and ")}
        order by m.received_at desc`,
    )
    .all(...params) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    companyId: String(r.companyId),
    channelId: String(r.channelId),
    channelLabel: r.channelLabel ? String(r.channelLabel) : undefined,
    channelKind: r.channelKind ? String(r.channelKind) : undefined,
    externalId: String(r.externalId),
    subject: r.subject ? String(r.subject) : null,
    snippet: String(r.snippet ?? ""),
    fromAddr: r.fromAddr ? String(r.fromAddr) : null,
    receivedAt: Number(r.receivedAt),
    read: Boolean(r.read),
    priority: Boolean(r.priority),
  }));
}

export function markCompanyMessageRead(
  principal: AuthPrincipal | null,
  messageId: string,
  read: boolean,
): InboxMessage {
  const db = getDb();
  const existing = db
    .prepare(
      "select id, company_id as companyId from inbox_messages where id = ?",
    )
    .get(messageId) as { id: string; companyId: string } | undefined;
  if (!existing) throw new AccessError(404, "Resource not found.");
  const companyId = requireAuth(principal, "write", existing.companyId);

  db.prepare(
    "update inbox_messages set read = ? where id = ? and company_id = ?",
  ).run(read ? 1 : 0, messageId, companyId);
  const updated = listCompanyInboxMessages(principal).find(
    (m) => m.id === messageId,
  );
  if (!updated) throw new AccessError(404, "Resource not found.");
  return updated;
}

export function syncCompanyInbox(principal: AuthPrincipal | null): {
  checkedChannels: number;
  connectedChannels: number;
} {
  const companyId = requireAuth(principal, "write");
  const db = getDb();
  const channels = listCompanyInboxChannels(principal);
  const now = Math.floor(Date.now() / 1000);
  let connected = 0;
  for (const ch of channels) {
    if (ch.status === "connected") {
      connected += 1;
      db.prepare(
        "update inbox_channels set last_sync_at = ? where id = ? and company_id = ?",
      ).run(now, ch.id, companyId);
    }
  }
  return { checkedChannels: channels.length, connectedChannels: connected };
}

// --- Client Funnel (Deals) --------------------------------------------------

export function listCompanyDeals(principal: AuthPrincipal | null): Deal[] {
  const companyId = requireAuth(principal, "read");
  const db = getDb();
  return db
    .prepare(
      `select id, company_id as companyId, name, stage,
              contact_email as contactEmail, value_cents as valueCents,
              currency, notes, updated_at as updatedAt
         from deals
        where company_id = ?
        order by updated_at desc, created_at desc`,
    )
    .all(companyId) as Deal[];
}

export function createCompanyDeal(
  principal: AuthPrincipal | null,
  input: {
    name: string;
    stage?: Deal["stage"];
    contactEmail?: string;
    valueCents?: number;
    currency?: string;
    notes?: string;
  },
): Deal {
  const companyId = requireAuth(principal, "write");
  const db = getDb();
  const id = `deal_${crypto.randomUUID()}`;
  const now = Math.floor(Date.now() / 1000);
  const stage = input.stage ?? "lead";
  const valueCents = input.valueCents ?? 0;
  const currency = (input.currency ?? "USD").toUpperCase();
  const contactEmail = input.contactEmail?.trim() || null;
  const notes = input.notes?.trim() || null;

  db.prepare(
    `insert into deals (id, company_id, name, stage, contact_email, value_cents, currency, notes, created_at, updated_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    companyId,
    input.name.trim(),
    stage,
    contactEmail,
    valueCents,
    currency,
    notes,
    now,
    now,
  );

  return {
    id,
    companyId,
    name: input.name.trim(),
    stage,
    contactEmail,
    valueCents,
    currency,
    notes,
    updatedAt: now,
  };
}

export function updateCompanyDeal(
  principal: AuthPrincipal | null,
  dealId: string,
  patch: {
    stage?: Deal["stage"];
    name?: string;
    valueCents?: number;
    notes?: string;
  },
): Deal {
  const db = getDb();
  const existing = db
    .prepare(
      `select id, company_id as companyId, name, stage, contact_email as contactEmail,
              value_cents as valueCents, currency, notes
         from deals where id = ?`,
    )
    .get(dealId) as Omit<Deal, "updatedAt"> | undefined;
  if (!existing) throw new AccessError(404, "Resource not found.");
  const companyId = requireAuth(principal, "write", existing.companyId);

  const now = Math.floor(Date.now() / 1000);
  const next = {
    name: patch.name?.trim() ?? existing.name,
    stage: patch.stage ?? existing.stage,
    valueCents: patch.valueCents ?? existing.valueCents,
    notes:
      patch.notes !== undefined ? patch.notes.trim() || null : existing.notes,
  };
  db.prepare(
    `update deals
        set name = ?, stage = ?, value_cents = ?, notes = ?, updated_at = ?
      where id = ? and company_id = ?`,
  ).run(
    next.name,
    next.stage,
    next.valueCents,
    next.notes,
    now,
    dealId,
    companyId,
  );

  return { ...existing, ...next, updatedAt: now };
}

// --- Tasks ------------------------------------------------------------------

export function listCompanyTasks(principal: AuthPrincipal | null): TaskItem[] {
  const companyId = requireAuth(principal, "read");
  const db = getDb();
  return db
    .prepare(
      `select t.id, t.company_id as companyId, t.lane_id as laneId,
              l.name as laneName, t.title, t.status, t.due_at as dueAt, t.sort
         from tasks t
         left join task_lanes l on l.id = t.lane_id
        where t.company_id = ?
        order by t.sort asc, t.created_at desc`,
    )
    .all(companyId) as TaskItem[];
}

export function createCompanyTask(
  principal: AuthPrincipal | null,
  input: {
    title: string;
    laneId?: string | null;
    status?: TaskItem["status"];
    dueAt?: number | null;
  },
): TaskItem {
  const companyId = requireAuth(principal, "write");
  const db = getDb();
  const id = `tsk_${crypto.randomUUID()}`;
  const status = input.status ?? "todo";
  const laneId = input.laneId ?? null;
  if (laneId) {
    const lane = db
      .prepare("select company_id as companyId from task_lanes where id = ?")
      .get(laneId) as { companyId: string } | undefined;
    if (!lane || lane.companyId !== companyId) {
      throw new AccessError(404, "Lane not found.");
    }
  }
  db.prepare(
    `insert into tasks (id, company_id, lane_id, title, status, due_at, sort)
     values (?, ?, ?, ?, ?, ?, 0)`,
  ).run(id, companyId, laneId, input.title.trim(), status, input.dueAt ?? null);

  return {
    id,
    companyId,
    laneId,
    title: input.title.trim(),
    status,
    dueAt: input.dueAt ?? null,
    sort: 0,
  };
}

export function updateCompanyTask(
  principal: AuthPrincipal | null,
  taskId: string,
  patch: {
    title?: string;
    laneId?: string | null;
    status?: TaskItem["status"];
    dueAt?: number | null;
  },
): TaskItem {
  const db = getDb();
  const existing = db
    .prepare(
      `select id, company_id as companyId, lane_id as laneId, title, status, due_at as dueAt, sort
         from tasks where id = ?`,
    )
    .get(taskId) as TaskItem | undefined;
  if (!existing) throw new AccessError(404, "Resource not found.");
  const companyId = requireAuth(principal, "write", existing.companyId);

  const next = {
    title: patch.title?.trim() ?? existing.title,
    laneId: patch.laneId !== undefined ? patch.laneId : existing.laneId,
    status: patch.status ?? existing.status,
    dueAt: patch.dueAt !== undefined ? patch.dueAt : existing.dueAt,
  };
  db.prepare(
    `update tasks
        set title = ?, lane_id = ?, status = ?, due_at = ?, updated_at = unixepoch()
      where id = ? and company_id = ?`,
  ).run(next.title, next.laneId, next.status, next.dueAt, taskId, companyId);

  return { ...existing, ...next };
}

// --- Growth & Social --------------------------------------------------------

export function listCompanySocialAccounts(
  principal: AuthPrincipal | null,
): SocialAccount[] {
  const companyId = requireAuth(principal, "read");
  return getDb()
    .prepare(
      `select id, company_id as companyId, platform, handle, status
         from social_accounts where company_id = ? order by platform asc`,
    )
    .all(companyId) as SocialAccount[];
}

export function createCompanySocialAccount(
  principal: AuthPrincipal | null,
  input: { platform: string; handle: string },
): SocialAccount {
  const companyId = requireAuth(principal, "write");
  const id = `soc_${crypto.randomUUID()}`;
  getDb()
    .prepare(
      `insert into social_accounts (id, company_id, platform, handle, status)
       values (?, ?, ?, ?, 'not_configured')`,
    )
    .run(id, companyId, input.platform.trim(), input.handle.trim());
  return {
    id,
    companyId,
    platform: input.platform.trim(),
    handle: input.handle.trim(),
    status: "not_configured",
  };
}

export function listCompanyCampaigns(
  principal: AuthPrincipal | null,
): Campaign[] {
  const companyId = requireAuth(principal, "read");
  return getDb()
    .prepare(
      `select id, company_id as companyId, name, channel, status, created_at as createdAt
         from campaigns where company_id = ? order by created_at desc`,
    )
    .all(companyId) as Campaign[];
}

export function createCompanyCampaign(
  principal: AuthPrincipal | null,
  input: { name: string; channel: string; status?: Campaign["status"] },
): Campaign {
  const companyId = requireAuth(principal, "write");
  const id = `cmp_${crypto.randomUUID()}`;
  const status = input.status ?? "draft";
  const now = Math.floor(Date.now() / 1000);
  getDb()
    .prepare(
      `insert into campaigns (id, company_id, name, channel, status, created_at)
       values (?, ?, ?, ?, ?, ?)`,
    )
    .run(id, companyId, input.name.trim(), input.channel.trim(), status, now);
  return {
    id,
    companyId,
    name: input.name.trim(),
    channel: input.channel.trim(),
    status,
    createdAt: now,
  };
}

export function listCompanyBrandDeals(
  principal: AuthPrincipal | null,
): BrandDeal[] {
  const companyId = requireAuth(principal, "read");
  return getDb()
    .prepare(
      `select id, company_id as companyId, brand, stage, value_cents as valueCents, currency
         from brand_deals where company_id = ? order by rowid desc`,
    )
    .all(companyId) as BrandDeal[];
}

export function createCompanyBrandDeal(
  principal: AuthPrincipal | null,
  input: {
    brand: string;
    stage?: BrandDeal["stage"];
    valueCents?: number;
    currency?: string;
  },
): BrandDeal {
  const companyId = requireAuth(principal, "write");
  const id = `bd_${crypto.randomUUID()}`;
  const stage = input.stage ?? "outreach";
  const valueCents = input.valueCents ?? 0;
  const currency = (input.currency ?? "USD").toUpperCase();
  getDb()
    .prepare(
      `insert into brand_deals (id, company_id, brand, stage, value_cents, currency)
       values (?, ?, ?, ?, ?, ?)`,
    )
    .run(id, companyId, input.brand.trim(), stage, valueCents, currency);
  return {
    id,
    companyId,
    brand: input.brand.trim(),
    stage,
    valueCents,
    currency,
  };
}

export function listCompanyContentItems(
  principal: AuthPrincipal | null,
): ContentItem[] {
  const companyId = requireAuth(principal, "read");
  return getDb()
    .prepare(
      `select id, company_id as companyId, kind, title, body, status, campaign_id as campaignId
         from content_items where company_id = ? order by rowid desc`,
    )
    .all(companyId) as ContentItem[];
}

export function createCompanyContentItem(
  principal: AuthPrincipal | null,
  input: {
    kind?: ContentItem["kind"];
    title: string;
    body?: string;
    status?: ContentItem["status"];
    campaignId?: string | null;
  },
): ContentItem {
  const companyId = requireAuth(principal, "write");
  const id = `cnt_${crypto.randomUUID()}`;
  const kind = input.kind ?? "post";
  const status = input.status ?? "idea";
  const body = input.body?.trim() ?? "";
  getDb()
    .prepare(
      `insert into content_items (id, company_id, kind, title, body, status, campaign_id)
       values (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      companyId,
      kind,
      input.title.trim(),
      body,
      status,
      input.campaignId ?? null,
    );
  return {
    id,
    companyId,
    kind,
    title: input.title.trim(),
    body,
    status,
    campaignId: input.campaignId ?? null,
  };
}

// --- Finance & Subscriptions ------------------------------------------------

export function listCompanyFinanceEntries(
  principal: AuthPrincipal | null,
  range: { from?: number; to?: number } = {},
): FinanceEntry[] {
  const companyId = requireAuth(principal, "read");
  const clauses = ["company_id = ?"];
  const params: Array<string | number> = [companyId];
  if (range.from !== undefined) {
    clauses.push("occurred_at >= ?");
    params.push(range.from);
  }
  if (range.to !== undefined) {
    clauses.push("occurred_at <= ?");
    params.push(range.to);
  }
  return getDb()
    .prepare(
      `select id, company_id as companyId, source, external_id as externalId,
              kind, amount_cents as amountCents, currency, occurred_at as occurredAt, memo
         from finance_entries
        where ${clauses.join(" and ")}
        order by occurred_at desc`,
    )
    .all(...params) as FinanceEntry[];
}

export function createCompanyFinanceEntry(
  principal: AuthPrincipal | null,
  input: {
    kind: FinanceEntry["kind"];
    amountCents: number;
    currency?: string;
    memo?: string;
  },
): FinanceEntry {
  const companyId = requireAuth(principal, "write");
  const id = `fin_${crypto.randomUUID()}`;
  const now = Math.floor(Date.now() / 1000);
  const currency = (input.currency ?? "USD").toUpperCase();
  const memo = input.memo?.trim() || null;
  getDb()
    .prepare(
      `insert into finance_entries (id, company_id, source, external_id, kind, amount_cents, currency, occurred_at, memo)
       values (?, ?, 'manual', ?, ?, ?, ?, ?, ?)`,
    )
    .run(id, companyId, id, input.kind, input.amountCents, currency, now, memo);
  return {
    id,
    companyId,
    source: "manual",
    externalId: id,
    kind: input.kind,
    amountCents: input.amountCents,
    currency,
    occurredAt: now,
    memo,
  };
}

export function getCompanySubscription(
  principal: AuthPrincipal | null,
): SubscriptionRecord {
  const companyId = requireAuth(principal, "read");
  const row = getDb()
    .prepare(
      `select plan, status, cancel_at_period_end as cancelAtPeriodEnd,
              current_period_end as currentPeriodEnd
         from subscriptions where company_id = ?`,
    )
    .get(companyId) as
    | {
        plan: SubscriptionRecord["plan"];
        status: SubscriptionRecord["status"];
        cancelAtPeriodEnd: number;
        currentPeriodEnd: number | null;
      }
    | undefined;

  return {
    companyId,
    plan: row?.plan ?? "free",
    status: row?.status ?? "free",
    cancelAtPeriodEnd: Boolean(row?.cancelAtPeriodEnd),
    currentPeriodEnd: row?.currentPeriodEnd ?? null,
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
  };
}

// --- Knowledge Core ---------------------------------------------------------

export function listCompanyKnowledge(
  principal: AuthPrincipal | null,
  query?: string,
): KnowledgeItem[] {
  const companyId = requireAuth(principal, "read");
  const rows = getDb()
    .prepare(
      `select id, company_id as companyId, source, title, body, tags, created_at as createdAt
         from knowledge_items
        where company_id = ?
        order by created_at desc`,
    )
    .all(companyId) as Array<{
    id: string;
    companyId: string;
    source: KnowledgeItem["source"];
    title: string;
    body: string;
    tags: string;
    createdAt: number;
  }>;

  const q = query?.trim().toLowerCase();
  return rows
    .map((r) => ({
      id: r.id,
      companyId: r.companyId,
      source: r.source,
      title: r.title,
      body: r.body,
      tags: parseJsonArray(r.tags),
      createdAt: r.createdAt,
    }))
    .filter((item) => {
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
}

export function createCompanyKnowledgeItem(
  principal: AuthPrincipal | null,
  input: {
    source?: KnowledgeItem["source"];
    title: string;
    body?: string;
    tags?: string[];
  },
): KnowledgeItem {
  const companyId = requireAuth(principal, "write");
  const id = `kn_${crypto.randomUUID()}`;
  const now = Math.floor(Date.now() / 1000);
  const source = input.source ?? "operator";
  const body = input.body?.trim() ?? "";
  const tags = input.tags ?? [];
  getDb()
    .prepare(
      `insert into knowledge_items (id, company_id, source, title, body, tags, created_at)
       values (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      companyId,
      source,
      input.title.trim(),
      body,
      JSON.stringify(tags),
      now,
    );
  return {
    id,
    companyId,
    source,
    title: input.title.trim(),
    body,
    tags,
    createdAt: now,
  };
}

// --- Integrations & Zero-Lock-In Export -------------------------------------

export function listCompanyIntegrations(
  principal: AuthPrincipal | null,
): IntegrationRecord[] {
  const companyId = requireAuth(principal, "read");
  const rows = getDb()
    .prepare(
      `select id, company_id as companyId, key, status
         from integrations where company_id = ? order by key asc`,
    )
    .all(companyId) as Array<{
    id: string;
    companyId: string;
    key: string;
    status: IntegrationRecord["status"];
  }>;

  return rows.map((r) => {
    const envConfigured = isEnvConnectorConfigured(r.key);
    return {
      ...r,
      status: envConfigured ? "connected" : "not_configured",
      envConfigured,
    };
  });
}

export function exportCompanyWorkspaceBundle(
  principal: AuthPrincipal | null,
): Record<string, unknown> {
  const companyId = requireAuth(principal, "read");
  const company = getDb()
    .prepare(
      "select id, name, slug, plan, created_at as createdAt from companies where id = ?",
    )
    .get(companyId);

  return {
    exportedAt: new Date().toISOString(),
    formatVersion: 1,
    company,
    agents: listCompanyAgents(principal),
    lanes: listCompanyLanes(principal),
    runs: listCompanyRuns(principal, 100),
    inboxChannels: listCompanyInboxChannels(principal),
    inboxMessages: listCompanyInboxMessages(principal),
    deals: listCompanyDeals(principal),
    tasks: listCompanyTasks(principal),
    socialAccounts: listCompanySocialAccounts(principal),
    campaigns: listCompanyCampaigns(principal),
    brandDeals: listCompanyBrandDeals(principal),
    contentItems: listCompanyContentItems(principal),
    financeEntries: listCompanyFinanceEntries(principal),
    knowledgeItems: listCompanyKnowledge(principal),
    integrations: listCompanyIntegrations(principal),
  };
}

// --- Done for You build requests (public intake; recon S20/S21/F07) ---------

export type BuildRequestTeamSize =
  "just_me" | "2_5" | "6_15" | "16_50" | "50_plus";
export type BuildRequestStatusValue =
  "new" | "replied" | "booked" | "won" | "archived";

export interface BuildRequest {
  id: string;
  name: string;
  email: string;
  companyName: string;
  teamSize: BuildRequestTeamSize;
  note: string;
  source: string;
  status: BuildRequestStatusValue;
  createdAt: number;
  updatedAt: number;
}

const BUILD_REQUEST_ROW = `id, name, email, company_name as companyName,
      team_size as teamSize, note, source, status,
      created_at as createdAt, updated_at as updatedAt`;

export function createBuildRequest(input: {
  name: string;
  email: string;
  companyName: string;
  teamSize: BuildRequestTeamSize;
  note?: string;
}): BuildRequest {
  const db = getDb();
  const id = `breq_${crypto.randomUUID()}`;
  const now = Math.floor(Date.now() / 1000);
  const note = input.note?.trim() ?? "";

  try {
    db.prepare(
      `insert into build_requests (id, name, email, company_name, team_size, note, source, status, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, 'dfy_form', 'new', ?, ?)`,
    ).run(
      id,
      input.name.trim(),
      input.email.toLowerCase(),
      input.companyName.trim(),
      input.teamSize,
      note,
      now,
      now,
    );
  } catch (err) {
    // idx_build_requests_open_email: partial unique index on lower(email)
    // while status is a live lead (new/replied/booked).
    if (
      err instanceof Error &&
      err.message.includes("idx_build_requests_open_email")
    ) {
      throw new AccessError(
        409,
        "You already have an open build request for this email. Reply to the confirmation email or wait for a reply.",
      );
    }
    throw err;
  }

  return {
    id,
    name: input.name.trim(),
    email: input.email.toLowerCase(),
    companyName: input.companyName.trim(),
    teamSize: input.teamSize,
    note,
    source: "dfy_form",
    status: "new",
    createdAt: now,
    updatedAt: now,
  };
}

export function listBuildRequests(
  principal: AuthPrincipal | null,
): BuildRequest[] {
  requireAuth(principal, "manage_billing");
  const db = getDb();
  return db
    .prepare(
      `select ${BUILD_REQUEST_ROW}
         from build_requests
        order by created_at desc, updated_at desc`,
    )
    .all() as BuildRequest[];
}

export function updateBuildRequestStatus(
  principal: AuthPrincipal | null,
  id: string,
  status: BuildRequestStatusValue,
): BuildRequest {
  const db = getDb();
  const existing = db
    .prepare(`select ${BUILD_REQUEST_ROW} from build_requests where id = ?`)
    .get(id) as BuildRequest | undefined;
  if (!existing) throw new AccessError(404, "Resource not found.");
  requireAuth(principal, "manage_billing");

  const now = Math.floor(Date.now() / 1000);
  db.prepare(
    `update build_requests set status = ?, updated_at = ? where id = ?`,
  ).run(status, now, id);
  return { ...existing, status, updatedAt: now };
}
