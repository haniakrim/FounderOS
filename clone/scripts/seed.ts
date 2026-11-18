import crypto from "node:crypto";
import { getDb } from "../lib/db";
import { createCompanyForOperator, upsertOperatorByEmail } from "../lib/auth";

export const DEMO_OPERATOR_EMAIL = "demo@workspace.test";
export const DEMO_OPERATOR_PASSWORD = "correct-horse-battery-staple";
export const DEMO_COMPANY_NAME = "Northwind Studio";

export function ensureDemoSeed(): {
  operatorId: string;
  companyId: string;
  seededNow: boolean;
} {
  const db = getDb();
  const existingFast = db
    .prepare("select id, company_id as companyId from operators where email = ?")
    .get(DEMO_OPERATOR_EMAIL) as { id: string; companyId: string | null } | undefined;

  if (existingFast?.companyId) {
    return { operatorId: existingFast.id, companyId: existingFast.companyId, seededNow: false };
  }

  const seedTx = db.transaction(() => {
    const existing = db
      .prepare("select id, company_id as companyId from operators where email = ?")
      .get(DEMO_OPERATOR_EMAIL) as { id: string; companyId: string | null } | undefined;

    if (existing?.companyId) {
      return { operatorId: existing.id, companyId: existing.companyId, seededNow: false };
    }

  const op = upsertOperatorByEmail(
    DEMO_OPERATOR_EMAIL,
    DEMO_OPERATOR_PASSWORD,
    "Alex Rivera"
  );
  const company = createCompanyForOperator(op.id, DEMO_COMPANY_NAME);
  const companyId = company.id;
  const now = Math.floor(Date.now() / 1000);

  // Seed one completed run + one awaiting-approval run so timelines have realistic state
  const agents = db
    .prepare("select id, name from agents where company_id = ? order by created_at asc")
    .all(companyId) as Array<{ id: string; name: string }>;
  const lanes = db
    .prepare("select id, name from task_lanes where company_id = ? order by sort asc")
    .all(companyId) as Array<{ id: string; name: string }>;

  if (agents[0]) {
    const run1 = `run_${crypto.randomUUID()}`;
    db.prepare(
      `insert into agent_runs (id, company_id, agent_id, lane_id, status, steps_used, started_at, finished_at, created_at)
       values (?, ?, ?, ?, 'succeeded', 3, ?, ?, ?)`
    ).run(
      run1,
      companyId,
      agents[0].id,
      lanes[0]?.id ?? null,
      now - 3600,
      now - 3540,
      now - 3600
    );

    const events = [
      {
        seq: 1,
        kind: "message",
        text: "Scanned 14 new inbox threads and grouped client renewals ahead of newsletters.",
      },
      {
        seq: 2,
        kind: "tool_call",
        text: "Matched 2 sender domains against active proposals in the client funnel.",
      },
      {
        seq: 3,
        kind: "finish",
        text: "Queued 2 reply drafts for operator approval; zero external emails sent.",
      },
    ];
    const insertEv = db.prepare(
      `insert into run_events (id, run_id, seq, kind, payload, created_at)
       values (?, ?, ?, ?, ?, ?)`
    );
    for (const ev of events) {
      insertEv.run(
        `ev_${crypto.randomUUID()}`,
        run1,
        ev.seq,
        ev.kind,
        JSON.stringify({ text: ev.text }),
        now - 3600 + ev.seq * 15
      );
    }
  }

  // Seed inbox channels & realistic fake messages (no real people)
  const channelId = `ch_${crypto.randomUUID()}`;
  db.prepare(
    `insert into inbox_channels (id, company_id, kind, label, address, status)
     values (?, ?, 'imap', 'Support & Sales Mailbox', 'hello@northwind.example', 'not_configured')`
  ).run(channelId, companyId);

  const insertMsg = db.prepare(
    `insert into inbox_messages
      (id, company_id, channel_id, external_id, subject, snippet, from_addr, received_at, read, priority)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertMsg.run(
    `msg_${crypto.randomUUID()}`,
    companyId,
    channelId,
    "ext-101",
    "Q4 retainer scope confirmation",
    "Can we lock the kick-off call for Tuesday morning and include the onboarding checklist?",
    "jordan@harborcraft.example",
    now - 1800,
    0,
    1
  );
  insertMsg.run(
    `msg_${crypto.randomUUID()}`,
    companyId,
    channelId,
    "ext-102",
    "Invoice receipt #1048",
    "Payment for the October milestone has cleared.",
    "billing@cedarlabs.example",
    now - 7200,
    1,
    0
  );

  // Seed client funnel deals
  const insertDeal = db.prepare(
    `insert into deals (id, company_id, name, stage, contact_email, value_cents, currency, notes, created_at, updated_at)
     values (?, ?, ?, ?, ?, ?, 'USD', ?, ?, ?)`
  );
  insertDeal.run(
    `deal_${crypto.randomUUID()}`,
    companyId,
    "Harborcraft Q4 Retainer",
    "proposal",
    "jordan@harborcraft.example",
    480000,
    "Scope reviewed; awaiting Tuesday sign-off.",
    now - 86400,
    now - 1800
  );
  insertDeal.run(
    `deal_${crypto.randomUUID()}`,
    companyId,
    "Cedar Labs Advisory",
    "client",
    "ops@cedarlabs.example",
    320000,
    "Monthly product audit active.",
    now - 172800,
    now - 7200
  );
  insertDeal.run(
    `deal_${crypto.randomUUID()}`,
    companyId,
    "Solstice Systems Discovery",
    "qualified",
    "team@solstice.example",
    250000,
    "Introductory call booked for next week.",
    now - 43200,
    now - 43200
  );

  // Seed tasks across lanes
  const insertTask = db.prepare(
    `insert into tasks (id, company_id, lane_id, title, status, due_at, sort)
     values (?, ?, ?, ?, ?, ?, ?)`
  );
  insertTask.run(
    `tsk_${crypto.randomUUID()}`,
    companyId,
    lanes[0]?.id ?? null,
    "Approve Harborcraft Q4 reply draft",
    "todo",
    now + 86400,
    1
  );
  insertTask.run(
    `tsk_${crypto.randomUUID()}`,
    companyId,
    lanes[1]?.id ?? null,
    "Send Solstice discovery questionnaire",
    "doing",
    now + 172800,
    2
  );
  insertTask.run(
    `tsk_${crypto.randomUUID()}`,
    companyId,
    lanes[2]?.id ?? null,
    "Reconcile October payout entries",
    "done",
    now - 3600,
    3
  );

  // Seed social, campaigns, brand deals, content items
  db.prepare(
    `insert into social_accounts (id, company_id, platform, handle, status)
     values (?, ?, 'LinkedIn', '@northwindstudio', 'not_configured')`
  ).run(`soc_${crypto.randomUUID()}`, companyId);

  const campaignId = `cmp_${crypto.randomUUID()}`;
  db.prepare(
    `insert into campaigns (id, company_id, name, channel, status, created_at)
     values (?, ?, 'Autumn Teardown Series', 'Newsletter', 'live', ?)`
  ).run(campaignId, companyId, now - 86400);

  db.prepare(
    `insert into brand_deals (id, company_id, brand, stage, value_cents, currency)
     values (?, ?, 'Fieldnote Tools', 'negotiating', 150000, 'USD')`
  ).run(`bd_${crypto.randomUUID()}`, companyId);

  db.prepare(
    `insert into content_items (id, company_id, kind, title, body, status, campaign_id)
     values (?, ?, 'post', 'How one-person studios keep client SLAs under 4 hours', 'Outline of inbox triage rules and approval gates.', 'draft', ?)`
  ).run(`cnt_${crypto.randomUUID()}`, companyId, campaignId);

  // Seed finance entries
  const insertFin = db.prepare(
    `insert into finance_entries (id, company_id, source, external_id, kind, amount_cents, currency, occurred_at, memo)
     values (?, ?, 'manual', ?, ?, ?, 'USD', ?, ?)`
  );
  insertFin.run(
    `fin_${crypto.randomUUID()}`,
    companyId,
    "seed-1",
    "charge",
    320000,
    now - 86400 * 3,
    "Cedar Labs monthly retainer"
  );
  insertFin.run(
    `fin_${crypto.randomUUID()}`,
    companyId,
    "seed-2",
    "fee",
    -9600,
    now - 86400 * 3,
    "Payment processing fee"
  );

  // Seed knowledge core items
  const insertKn = db.prepare(
    `insert into knowledge_items (id, company_id, source, title, body, tags, created_at)
     values (?, ?, ?, ?, ?, ?, ?)`
  );
  insertKn.run(
    `kn_${crypto.randomUUID()}`,
    companyId,
    "operator",
    "Client communication playbook",
    "Always confirm scope changes in writing before starting implementation. Never auto-send pricing replies without human review.",
    JSON.stringify(["sop", "clients", "inbox"]),
    now - 86400 * 5
  );
  insertKn.run(
    `kn_${crypto.randomUUID()}`,
    companyId,
    "document",
    "Standard retainer tiers",
    "Advisory starts at $3,200/mo; full product execution starts at $4,800/mo with weekly async checkpoints.",
    JSON.stringify(["pricing", "sales"]),
    now - 86400 * 4
  );

    return { operatorId: op.id, companyId, seededNow: true };
  });

  return seedTx.immediate();
}

if (require.main === module) {
  const result = ensureDemoSeed();
  console.log(
    result.seededNow
      ? `Seeded demo workspace (${DEMO_OPERATOR_EMAIL} -> ${result.companyId}).`
      : `Demo workspace already present (${DEMO_OPERATOR_EMAIL} -> ${result.companyId}).`
  );
}
