-- FounderOS clone schema (SQLite, better-sqlite3). SQLite dialect mirrors the
-- recon model in replica/recon.md. Access rule: no RLS in SQLite — every query
-- runs a company_id/operator_id check in the data layer (house lib/data.ts pattern).

PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- companies -------------------------------------------------------------------
create table companies (
  id                text primary key,                       -- uuid
  name              text not null,
  slug              text not null unique,
  owner_operator_id text not null references operators(id) on delete cascade,
  plan              text not null default 'free' check (plan in ('free','business')),
  created_at        integer not null default (unixepoch()),
  updated_at        integer not null default (unixepoch())
);

-- operators + auth ------------------------------------------------------------
create table operators (
  id            text primary key,
  email         text not null unique,
  password_hash text,                        -- null until one is set
  display_name  text,
  company_id    text references companies(id) on delete set null,
  created_at    integer not null default (unixepoch()),
  updated_at    integer not null default (unixepoch())
);

-- one row per external identity: google link, passkey credential, webauthn
create table operator_identities (
  id           text primary key,
  operator_id  text not null references operators(id) on delete cascade,
  provider     text not null check (provider in ('google','passkey')),
  external_uid text,                        -- google sub
  credential   text,                        -- webauthn credential json
  unique (provider, external_uid)
);

create table sessions (
  id          text primary key,              -- sha256 of the cookie token
  operator_id text not null references operators(id) on delete cascade,
  company_id  text references companies(id) on delete cascade,
  expires_at  integer not null,
  created_at  integer not null default (unixepoch())
);
create index idx_sessions_operator on sessions (operator_id, expires_at);

create table magic_links (
  id          text primary key,
  token_hash  text not null unique,          -- sha256 of the emailed token
  email       text not null,
  operator_id text references operators(id) on delete cascade,
  purpose     text not null check (purpose in ('login','signup','forgot')),
  expires_at  integer not null,              -- 15 minutes after issue
  consumed_at integer
);
create index idx_magic_email on magic_links (email, expires_at);

create table oauth_states (
  id         text primary key,
  state_hash text not null unique,
  purpose    text not null check (purpose in ('login','link')),
  expires_at integer not null
);

-- agents + runs ---------------------------------------------------------------
create table agents (
  id          text primary key,
  company_id  text not null references companies(id) on delete cascade,
  name        text not null,
  kind        text not null default 'assistant'
              check (kind in ('assistant','monitor','outbound','custom')),
  skills      text not null default '[]',    -- json array of skill keys
  status      text not null default 'idle'
              check (status in ('idle','running','paused','disabled')),
  created_at  integer not null default (unixepoch()),
  updated_at  integer not null default (unixepoch()),
  unique (company_id, name)
);

create table task_lanes (
  id         text primary key,
  company_id text not null references companies(id) on delete cascade,
  name       text not null,
  sort       integer not null default 0,
  unique (company_id, name)
);

-- hard constraint from recon: one active run per agent, enforced in the DB
create table agent_runs (
  id         text primary key,
  company_id text not null references companies(id) on delete cascade,
  agent_id   text not null references agents(id) on delete cascade,
  lane_id    text references task_lanes(id) on delete set null,
  status     text not null default 'queued'
             check (status in ('queued','running','succeeded','failed','cancelled')),
  started_at integer,
  finished_at integer,
  error      text,
  created_at integer not null default (unixepoch())
);
create index idx_runs_company_status on agent_runs (company_id, status);
create unique index one_active_run_per_agent
  on agent_runs (agent_id) where status in ('queued','running');

create table run_events (
  id        text primary key,
  run_id    text not null references agent_runs(id) on delete cascade,
  seq       integer not null,
  kind      text not null check (kind in ('tool_call','message','decision','error','finish')),
  payload   text not null default '{}',      -- json
  created_at integer not null default (unixepoch()),
  unique (run_id, seq)
);

-- comms inbox -----------------------------------------------------------------
create table inbox_channels (
  id         text primary key,
  company_id text not null references companies(id) on delete cascade,
  kind       text not null check (kind in ('imap','slack','whatsapp','email_forward')),
  label      text not null,
  address    text,
  config     text not null default '{}',     -- json, secrets live in env, never here
  status     text not null default 'not_configured'
             check (status in ('not_configured','connected','error')),
  last_sync_at integer,
  created_at integer not null default (unixepoch())
);

create table inbox_messages (
  id          text primary key,
  company_id  text not null references companies(id) on delete cascade,
  channel_id  text not null references inbox_channels(id) on delete cascade,
  external_id text not null,                 -- provider message id
  thread_id   text,
  subject     text,
  snippet     text not null default '',
  from_addr   text,
  received_at integer not null,              -- utc unix seconds
  read        integer not null default 0,
  priority    integer not null default 0,
  unique (company_id, channel_id, external_id)
);
create index idx_inbox_recent on inbox_messages (company_id, received_at desc);

-- funnel / tasks ----------------------------------------------------------------
create table deals (
  id         text primary key,
  company_id text not null references companies(id) on delete cascade,
  name       text not null,
  stage      text not null default 'lead'
             check (stage in ('lead','qualified','proposal','client','lost')),
  contact_email text,
  value_cents integer not null default 0,
  currency   text not null default 'USD',
  next_step_at integer,
  notes      text,
  created_at integer not null default (unixepoch()),
  updated_at integer not null default (unixepoch())
);
create index idx_deals_stage on deals (company_id, stage);

create table tasks (
  id         text primary key,
  company_id text not null references companies(id) on delete cascade,
  lane_id    text references task_lanes(id) on delete set null,
  title      text not null,
  status     text not null default 'todo'
             check (status in ('todo','doing','in_review','done')),
  due_at     integer,
  sort       integer not null default 0
);
create index idx_tasks_lane on tasks (company_id, lane_id, sort);

-- social / finance ---------------------------------------------------------------
create table social_accounts (
  id         text primary key,
  company_id text not null references companies(id) on delete cascade,
  platform   text not null,
  handle     text not null,
  status     text not null default 'not_configured'
             check (status in ('not_configured','connected','error')),
  config     text not null default '{}',
  unique (company_id, platform, handle)
);

create table campaigns (
  id         text primary key,
  company_id text not null references companies(id) on delete cascade,
  name       text not null,
  channel    text not null,                   -- platform key or 'email'
  status     text not null default 'draft' check (status in ('draft','live','done','paused')),
  starts_at  integer,
  created_at integer not null default (unixepoch())
);

create table brand_deals (
  id          text primary key,
  company_id  text not null references companies(id) on delete cascade,
  brand       text not null,
  stage       text not null default 'outreach'
              check (stage in ('outreach','negotiating','signed','delivered','paid')),
  value_cents integer not null default 0,
  currency    text not null default 'USD',
  deal_date   integer
);

create table content_items (
  id         text primary key,
  company_id text not null references companies(id) on delete cascade,
  kind       text not null default 'post' check (kind in ('post','script','asset')),
  title      text not null,
  body       text not null default '',
  status     text not null default 'idea' check (status in ('idea','draft','review','published')),
  campaign_id text references campaigns(id) on delete set null
);

create table finance_entries (
  id          text primary key,
  company_id  text not null references companies(id) on delete cascade,
  source      text not null check (source in ('stripe','paypal','manual')),
  external_id text,                          -- provider event/payment id
  kind        text not null check (kind in ('charge','payout','refund','fee','manual')),
  amount_cents integer not null,             -- signed
  currency    text not null default 'USD',
  occurred_at integer not null,
  memo        text,
  unique (company_id, source, external_id)
);
create index idx_finance_recent on finance_entries (company_id, occurred_at desc);

-- knowledge + meta ----------------------------------------------------------------
create table knowledge_items (
  id         text primary key,
  company_id text not null references companies(id) on delete cascade,
  source     text not null check (source in ('operator','agent','document')),
  title      text not null,
  body       text not null default '',
  tags       text not null default '[]',
  created_at integer not null default (unixepoch())
);
create index idx_knowledge_company on knowledge_items (company_id);

create table integrations (
  id        text primary key,
  company_id text not null references companies(id) on delete cascade,
  key       text not null,                   -- notion, stripe, paypal, ...
  status    text not null default 'not_configured'
            check (status in ('not_configured','connected','error')),
  config    text not null default '{}',
  unique (company_id, key)
);

create table webhook_events (
  id         text primary key,               -- stripe event id
  source     text not null,
  payload    text not null,                  -- raw json, idempotency anchor
  handled_at integer
);

-- boot recovery: runs left 'running' by a crash flip to 'failed' at startup

-- done-for-you intake (recon S20/S21/F07, 2026-11-26) ---------------------------
-- Public lead capture for the Done for You offer. Prospects submit before
-- signup, so no owner row. Access: operator-only read; the data layer checks
-- the session is the company's owner operator for any SELECT or UPDATE.
create table build_requests (
  id             text primary key,                       -- uuid
  name           text not null,
  email          text not null,                          -- unique while open
  company_name   text not null,
  team_size      text not null
                 check (team_size in ('just_me','2_5','6_15','16_50','50_plus')),
  note           text not null default '',
  source         text not null default 'dfy_form',
  created_at     integer not null default (unixepoch()),
  status         text not null default 'new'
                 check (status in ('new','replied','booked','won','archived')),
  updated_at     integer not null default (unixepoch())
);
create index idx_build_requests_status on build_requests (status, created_at);
-- one open request per email: dup submissions bounce at the DB; repeat
-- prospects allowed once an older request reaches won/archived
create unique index idx_build_requests_open_email
  on build_requests (lower(email))
  where status in ('new','replied','booked');
