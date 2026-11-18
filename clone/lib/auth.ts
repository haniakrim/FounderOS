import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "./db";
import type { AuthPrincipal, OperatorRole } from "./authz";

export const SESSION_COOKIE_NAME = "ws_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const MAGIC_LINK_TTL_SECONDS = 15 * 60; // 15 minutes

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  if (!stored) return false;
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expectedHex] = parts;
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export interface SessionInfo extends AuthPrincipal {
  companyName: string | null;
  companySlug: string | null;
  companyPlan: "free" | "pro" | "business" | null;
  expiresAt: number;
}

export function createSession(
  operatorId: string,
  companyId: string | null,
  nowSec = Math.floor(Date.now() / 1000)
): { rawToken: string; expiresAt: number } {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = nowSec + SESSION_TTL_SECONDS;
  db.prepare(
    `insert into sessions (id, operator_id, company_id, expires_at, created_at)
     values (?, ?, ?, ?, ?)`
  ).run(tokenHash, operatorId, companyId, expiresAt, nowSec);
  return { rawToken, expiresAt };
}

export function getSessionByToken(
  rawToken: string | undefined | null,
  nowSec = Math.floor(Date.now() / 1000)
): SessionInfo | null {
  if (!rawToken) return null;
  const db = getDb();
  const tokenHash = sha256Hex(rawToken);
  const row = db
    .prepare(
      `select s.operator_id as operatorId,
              s.expires_at as expiresAt,
              o.email as email,
              o.role as role,
              coalesce(s.company_id, o.company_id) as companyId,
              c.name as companyName,
              c.slug as companySlug,
              c.plan as companyPlan
         from sessions s
         join operators o on o.id = s.operator_id
         left join companies c on c.id = coalesce(s.company_id, o.company_id)
        where s.id = ? and s.expires_at > ?`
    )
    .get(tokenHash, nowSec) as
    | {
        operatorId: string;
        expiresAt: number;
        email: string;
        role: OperatorRole;
        companyId: string | null;
        companyName: string | null;
        companySlug: string | null;
        companyPlan: "free" | "pro" | "business" | null;
      }
    | undefined;

  if (!row) return null;
  return row;
}

export function readServerSession(): SessionInfo | null {
  try {
    const store = cookies();
    const raw = store.get(SESSION_COOKIE_NAME)?.value;
    return getSessionByToken(raw);
  } catch {
    return null;
  }
}

export function revokeSessionByToken(rawToken: string | undefined | null): void {
  if (!rawToken) return;
  const db = getDb();
  db.prepare("delete from sessions where id = ?").run(sha256Hex(rawToken));
}

export function revokeAllSessionsForOperator(operatorId: string): number {
  const db = getDb();
  return db.prepare("delete from sessions where operator_id = ?").run(operatorId).changes;
}

export function buildSessionCookie(
  rawToken: string,
  expiresAt: number,
  isHttps = false
): {
  name: string;
  value: string;
  httpOnly: true;
  sameSite: "lax";
  secure: boolean;
  path: string;
  expires: Date;
} {
  const secure =
    process.env.SESSION_COOKIE_SECURE === "true" ||
    (isHttps && process.env.SESSION_COOKIE_SECURE !== "false");
  return {
    name: SESSION_COOKIE_NAME,
    value: rawToken,
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    expires: new Date(expiresAt * 1000),
  };
}

export function upsertOperatorByEmail(
  email: string,
  password?: string,
  displayName?: string
): { id: string; email: string; companyId: string | null; isNew: boolean } {
  const db = getDb();
  const normalized = email.trim().toLowerCase();
  const existing = db
    .prepare("select id, email, company_id as companyId from operators where email = ?")
    .get(normalized) as { id: string; email: string; companyId: string | null } | undefined;

  if (existing) {
    if (password) {
      db.prepare("update operators set password_hash = ?, updated_at = unixepoch() where id = ?").run(
        hashPassword(password),
        existing.id
      );
    }
    return { ...existing, isNew: false };
  }

  const id = `op_${crypto.randomUUID()}`;
  const pwHash = password ? hashPassword(password) : null;
  db.prepare(
    `insert into operators (id, email, password_hash, display_name, role)
     values (?, ?, ?, ?, 'owner')
     on conflict(email) do nothing`
  ).run(id, normalized, pwHash, displayName?.trim() || null);
  const row = db
    .prepare("select id, email, company_id as companyId from operators where email = ?")
    .get(normalized) as { id: string; email: string; companyId: string | null };
  return { ...row, isNew: row.id === id };
}

export function authenticateWithPassword(
  email: string,
  password: string
): { operatorId: string; companyId: string | null } | null {
  const db = getDb();
  const normalized = email.trim().toLowerCase();
  const row = db
    .prepare(
      `select id, password_hash as passwordHash, company_id as companyId
         from operators
        where email = ?`
    )
    .get(normalized) as
    | { id: string; passwordHash: string | null; companyId: string | null }
    | undefined;

  if (!row || !verifyPassword(password, row.passwordHash)) {
    return null;
  }
  return { operatorId: row.id, companyId: row.companyId };
}

export function issueMagicLink(
  email: string,
  purpose: "login" | "signup" | "forgot",
  nextPath?: string,
  nowSec = Math.floor(Date.now() / 1000)
): { rawToken: string; expiresAt: number; operatorExists: boolean } {
  const db = getDb();
  const normalized = email.trim().toLowerCase();
  let operator = db
    .prepare("select id from operators where email = ?")
    .get(normalized) as { id: string } | undefined;

  if (!operator && purpose === "signup") {
    const created = upsertOperatorByEmail(normalized);
    operator = { id: created.id };
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = nowSec + MAGIC_LINK_TTL_SECONDS;
  db.prepare(
    `insert into magic_links (id, token_hash, email, operator_id, purpose, next_path, expires_at)
     values (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    `ml_${crypto.randomUUID()}`,
    tokenHash,
    normalized,
    operator?.id ?? null,
    purpose,
    nextPath ?? null,
    expiresAt
  );

  return { rawToken, expiresAt, operatorExists: Boolean(operator) };
}

export function consumeMagicLink(
  rawToken: string,
  nowSec = Math.floor(Date.now() / 1000)
): {
  operatorId: string;
  companyId: string | null;
  purpose: "login" | "signup" | "forgot";
  nextPath: string | null;
} | null {
  const db = getDb();
  const tokenHash = sha256Hex(rawToken.trim());

  const tx = db.transaction(() => {
    const link = db
      .prepare(
        `select id, email, operator_id as operatorId, purpose, next_path as nextPath,
                expires_at as expiresAt, consumed_at as consumedAt
           from magic_links
          where token_hash = ?`
      )
      .get(tokenHash) as
      | {
          id: string;
          email: string;
          operatorId: string | null;
          purpose: "login" | "signup" | "forgot";
          nextPath: string | null;
          expiresAt: number;
          consumedAt: number | null;
        }
      | undefined;

    if (!link || link.consumedAt !== null || link.expiresAt <= nowSec) {
      return null;
    }

    const updated = db
      .prepare("update magic_links set consumed_at = ? where id = ? and consumed_at is null")
      .run(nowSec, link.id);
    if (updated.changes !== 1) return null;

    let operatorId = link.operatorId;
    if (!operatorId) {
      const created = upsertOperatorByEmail(link.email);
      operatorId = created.id;
    }
    const op = db
      .prepare("select company_id as companyId from operators where id = ?")
      .get(operatorId) as { companyId: string | null } | undefined;

    return {
      operatorId,
      companyId: op?.companyId ?? null,
      purpose: link.purpose,
      nextPath: link.nextPath,
    };
  });

  return tx();
}

export function resetPasswordWithToken(
  rawToken: string,
  newPassword: string,
  nowSec = Math.floor(Date.now() / 1000)
): { operatorId: string; companyId: string | null } | null {
  const consumed = consumeMagicLink(rawToken, nowSec);
  if (!consumed || consumed.purpose !== "forgot") {
    return null;
  }
  const db = getDb();
  db.prepare("update operators set password_hash = ?, updated_at = ? where id = ?").run(
    hashPassword(newPassword),
    nowSec,
    consumed.operatorId
  );
  // Revoke existing sessions on password reset for safety
  revokeAllSessionsForOperator(consumed.operatorId);
  return { operatorId: consumed.operatorId, companyId: consumed.companyId };
}

function slugifyCompany(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return base || "workspace";
}

export function createCompanyForOperator(
  operatorId: string,
  name: string,
  sessionRawToken?: string
): { id: string; name: string; slug: string } {
  const db = getDb();
  const trimmed = name.trim();

  const tx = db.transaction(() => {
    const existing = db
      .prepare(
        `select c.id, c.name, c.slug
           from operators o
           join companies c on c.id = o.company_id
          where o.id = ?`
      )
      .get(operatorId) as { id: string; name: string; slug: string } | undefined;

    if (existing) {
      db.prepare("update companies set name = ?, updated_at = unixepoch() where id = ?").run(
        trimmed,
        existing.id
      );
      if (sessionRawToken) {
        db.prepare("update sessions set company_id = ? where id = ?").run(
          existing.id,
          sha256Hex(sessionRawToken)
        );
      }
      return { ...existing, name: trimmed };
    }

    const companyId = `co_${crypto.randomUUID()}`;
    const baseSlug = slugifyCompany(trimmed);
    let slug = baseSlug;
    let suffix = 1;
    while (db.prepare("select 1 from companies where slug = ?").get(slug)) {
      suffix += 1;
      slug = `${baseSlug}-${suffix}`;
    }

    db.prepare(
      `insert into companies (id, name, slug, owner_operator_id, plan)
       values (?, ?, ?, ?, 'free')`
    ).run(companyId, trimmed, slug, operatorId);

    db.prepare(
      `update operators set company_id = ?, role = 'owner', updated_at = unixepoch() where id = ?`
    ).run(companyId, operatorId);

    db.prepare(
      `insert into subscriptions (company_id, plan, status)
       values (?, 'free', 'free')`
    ).run(companyId);

    if (sessionRawToken) {
      db.prepare("update sessions set company_id = ? where id = ?").run(
        companyId,
        sha256Hex(sessionRawToken)
      );
    }

    // Seed starter lanes and starter agents for the new workspace
    const lanes = [
      { id: `lane_${crypto.randomUUID()}`, name: "Inbox & Triage", sort: 1 },
      { id: `lane_${crypto.randomUUID()}`, name: "Pipeline & Follow-up", sort: 2 },
      { id: `lane_${crypto.randomUUID()}`, name: "Operations & Ops", sort: 3 },
    ];
    const insertLane = db.prepare(
      "insert into task_lanes (id, company_id, name, sort) values (?, ?, ?, ?)"
    );
    for (const lane of lanes) {
      insertLane.run(lane.id, companyId, lane.name, lane.sort);
    }

    const starterAgents = [
      {
        id: `ag_${crypto.randomUUID()}`,
        name: "Inbox triage",
        kind: "monitor",
        skills: JSON.stringify(["Mail sorting", "Priority flags", "Draft replies"]),
        approvalMode: "review",
      },
      {
        id: `ag_${crypto.randomUUID()}`,
        name: "Pipeline follow-up",
        kind: "outbound",
        skills: JSON.stringify(["Stale deal checks", "Follow-up drafts", "Stage notes"]),
        approvalMode: "review",
      },
      {
        id: `ag_${crypto.randomUUID()}`,
        name: "Weekly digest",
        kind: "assistant",
        skills: JSON.stringify(["Cash summary", "Open tasks", "Knowledge brief"]),
        approvalMode: "auto",
      },
    ];
    const insertAgent = db.prepare(
      `insert into agents (id, company_id, name, kind, skills, approval_mode, step_budget, status)
       values (?, ?, ?, ?, ?, ?, 10, 'idle')`
    );
    for (const ag of starterAgents) {
      insertAgent.run(ag.id, companyId, ag.name, ag.kind, ag.skills, ag.approvalMode);
    }

    // Starter integrations (all honestly marked not_configured until env keys are set)
    const connectorKeys = ["imap", "slack", "stripe", "paypal", "notion", "resend"];
    const insertIntegration = db.prepare(
      "insert into integrations (id, company_id, key, status) values (?, ?, ?, 'not_configured')"
    );
    for (const key of connectorKeys) {
      insertIntegration.run(`int_${crypto.randomUUID()}`, companyId, key);
    }

    return { id: companyId, name: trimmed, slug };
  });

  return tx();
}

export function deleteOperatorAccount(operatorId: string): boolean {
  const db = getDb();
  const tx = db.transaction(() => {
    db.prepare("delete from companies where owner_operator_id = ?").run(operatorId);
    const res = db.prepare("delete from operators where id = ?").run(operatorId);
    return res.changes > 0;
  });
  return tx();
}
