-- Workforce, saved workflows, run limits, and security audit log (from logged-in S05–S19 recon).

create table if not exists company_limits (
  company_id            text primary key references companies(id) on delete cascade,
  per_run_limit_cents   integer not null default 500,    -- $5.00 default
  daily_agent_cap_cents integer not null default 2000,   -- $20.00 default
  monthly_budget_cents  integer not null default 5000,   -- $50.00 default
  allow_external_writes integer not null default 0,      -- off by default: draft-first
  allow_scheduled_runs  integer not null default 0,
  updated_at            integer not null default (unixepoch())
);

create table if not exists team_invites (
  id                text primary key,
  company_id        text not null references companies(id) on delete cascade,
  email             text not null,
  role              text not null default 'member' check (role in ('owner','admin','member')),
  monthly_cap_cents integer not null default 2500,
  status            text not null default 'invited' check (status in ('active','invited','revoked')),
  created_at        integer not null default (unixepoch()),
  unique (company_id, email)
);

create table if not exists saved_workflows (
  id          text primary key,
  company_id  text not null references companies(id) on delete cascade,
  agent_id    text references agents(id) on delete set null,
  name        text not null,
  prompt      text not null default '',
  schedule    text not null default 'manual' check (schedule in ('manual','daily','weekly')),
  last_run_at integer,
  created_at  integer not null default (unixepoch())
);

create table if not exists audit_events (
  id         text primary key,
  company_id text not null references companies(id) on delete cascade,
  actor      text not null,
  kind       text not null default 'security',
  summary    text not null,
  created_at integer not null default (unixepoch())
);
create index if not exists idx_audit_company_recent on audit_events (company_id, created_at desc);
