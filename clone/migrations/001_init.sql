-- Clone initial schema (synced from replica/schema.sql).
-- Access rule: SQLite has no RLS; every query enforces company_id/operator_id via lib/authz.ts.

create table if not exists operators (
  id            text primary key,
  email         text not null unique,
  password_hash text,
  display_name  text,
  company_id    text,
  role          text not null default 'owner' check (role in ('owner','admin','member')),
  created_at    integer not null default (unixepoch()),
  updated_at    integer not null default (unixepoch())
);

create table if not exists companies (
  id                text primary key,
  name              text not null,
  slug              text not null unique,
  owner_operator_id text not null references operators(id) on delete cascade,
  plan              text not null default 'free' check (plan in ('free','pro','business')),
  created_at        integer not null default (unixepoch()),
  updated_at        integer not null default (unixepoch())
);

create table if not exists operator_identities (
  id           text primary key,
  operator_id  text not null references operators(id) on delete cascade,
  provider     text not null check (provider in ('google','passkey')),
  external_uid text,
  credential   text,
  unique (provider, external_uid)
);

create table if not exists sessions (
  id          text primary key,
  operator_id text not null references operators(id) on delete cascade,
  company_id  text references companies(id) on delete cascade,
  expires_at  integer not null,
  created_at  integer not null default (unixepoch())
);
create index if not exists idx_sessions_operator on sessions (operator_id, expires_at);

create table if not exists magic_links (
  id          text primary key,
  token_hash  text not null unique,
  email       text not null,
  operator_id text references operators(id) on delete cascade,
  purpose     text not null check (purpose in ('login','signup','forgot')),
  next_path   text,
  expires_at  integer not null,
  consumed_at integer
);
create index if not exists idx_magic_email on magic_links (email, expires_at);

create table if not exists oauth_states (
  id         text primary key,
  state_hash text not null unique,
  purpose    text not null check (purpose in ('login','link')),
  next_path  text,
  expires_at integer not null
);

create table if not exists agents (
  id            text primary key,
  company_id    text not null references companies(id) on delete cascade,
  name          text not null,
  kind          text not null default 'assistant'
                check (kind in ('assistant','monitor','outbound','custom')),
  skills        text not null default '[]',
  instructions  text not null default '',
  approval_mode text not null default 'review'
                check (approval_mode in ('auto','review','dry_run')),
  step_budget   integer not null default 10,
  status        text not null default 'idle'
                check (status in ('idle','running','paused','disabled')),
  created_at    integer not null default (unixepoch()),
  updated_at    integer not null default (unixepoch()),
  unique (company_id, name)
);

create table if not exists task_lanes (
  id         text primary key,
  company_id text not null references companies(id) on delete cascade,
  name       text not null,
  sort       integer not null default 0,
  unique (company_id, name)
);

create table if not exists agent_runs (
  id                text primary key,
  company_id        text not null references companies(id) on delete cascade,
  agent_id          text not null references agents(id) on delete cascade,
  lane_id           text references task_lanes(id) on delete set null,
  status            text not null default 'queued'
                    check (status in ('queued','awaiting_approval','running','succeeded','failed','cancelled')),
  dry_run           integer not null default 0,
  requires_approval integer not null default 0,
  approved_at       integer,
  steps_used        integer not null default 0,
  started_at        integer,
  finished_at       integer,
  error             text,
  created_at        integer not null default (unixepoch())
);
create index if not exists idx_runs_company_status on agent_runs (company_id, status);
create unique index if not exists one_active_run_per_agent
  on agent_runs (agent_id) where status in ('queued','awaiting_approval','running');

create table if not exists run_events (
  id         text primary key,
  run_id     text not null references agent_runs(id) on delete cascade,
  seq        integer not null,
  kind       text not null check (kind in ('tool_call','message','decision','error','finish')),
  payload    text not null default '{}',
  created_at integer not null default (unixepoch()),
  unique (run_id, seq)
);

create table if not exists inbox_channels (
  id           text primary key,
  company_id   text not null references companies(id) on delete cascade,
  kind         text not null check (kind in ('imap','slack','whatsapp','email_forward')),
  label        text not null,
  address      text,
  config       text not null default '{}',
  status       text not null default 'not_configured'
               check (status in ('not_configured','connected','error')),
  last_sync_at integer,
  created_at   integer not null default (unixepoch())
);

create table if not exists inbox_messages (
  id          text primary key,
  company_id  text not null references companies(id) on delete cascade,
  channel_id  text not null references inbox_channels(id) on delete cascade,
  external_id text not null,
  thread_id   text,
  subject     text,
  snippet     text not null default '',
  from_addr   text,
  received_at integer not null,
  read        integer not null default 0,
  priority    integer not null default 0,
  unique (company_id, channel_id, external_id)
);
create index if not exists idx_inbox_recent on inbox_messages (company_id, received_at desc);

create table if not exists deals (
  id            text primary key,
  company_id    text not null references companies(id) on delete cascade,
  name          text not null,
  stage         text not null default 'lead'
                check (stage in ('lead','qualified','proposal','client','lost')),
  contact_email text,
  value_cents   integer not null default 0,
  currency      text not null default 'USD',
  next_step_at  integer,
  notes         text,
  created_at    integer not null default (unixepoch()),
  updated_at    integer not null default (unixepoch())
);
create index if not exists idx_deals_stage on deals (company_id, stage);

create table if not exists tasks (
  id         text primary key,
  company_id text not null references companies(id) on delete cascade,
  lane_id    text references task_lanes(id) on delete set null,
  title      text not null,
  status     text not null default 'todo'
             check (status in ('todo','doing','in_review','done')),
  due_at     integer,
  sort       integer not null default 0,
  created_at integer not null default (unixepoch()),
  updated_at integer not null default (unixepoch())
);
create index if not exists idx_tasks_lane on tasks (company_id, lane_id, sort);

create table if not exists social_accounts (
  id         text primary key,
  company_id text not null references companies(id) on delete cascade,
  platform   text not null,
  handle     text not null,
  status     text not null default 'not_configured'
             check (status in ('not_configured','connected','error')),
  config     text not null default '{}',
  unique (company_id, platform, handle)
);

create table if not exists campaigns (
  id         text primary key,
  company_id text not null references companies(id) on delete cascade,
  name       text not null,
  channel    text not null,
  status     text not null default 'draft' check (status in ('draft','live','done','paused')),
  starts_at  integer,
  created_at integer not null default (unixepoch())
);

create table if not exists brand_deals (
  id          text primary key,
  company_id  text not null references companies(id) on delete cascade,
  brand       text not null,
  stage       text not null default 'outreach'
              check (stage in ('outreach','negotiating','signed','delivered','paid')),
  value_cents integer not null default 0,
  currency    text not null default 'USD',
  deal_date   integer
);

create table if not exists content_items (
  id          text primary key,
  company_id  text not null references companies(id) on delete cascade,
  kind        text not null default 'post' check (kind in ('post','script','asset')),
  title       text not null,
  body        text not null default '',
  status      text not null default 'idea' check (status in ('idea','draft','review','published')),
  campaign_id text references campaigns(id) on delete set null
);

create table if not exists finance_entries (
  id           text primary key,
  company_id   text not null references companies(id) on delete cascade,
  source       text not null check (source in ('stripe','paypal','manual')),
  external_id  text,
  kind         text not null check (kind in ('charge','payout','refund','fee','manual')),
  amount_cents integer not null,
  currency     text not null default 'USD',
  occurred_at  integer not null,
  memo         text,
  unique (company_id, source, external_id)
);
create index if not exists idx_finance_recent on finance_entries (company_id, occurred_at desc);

create table if not exists knowledge_items (
  id         text primary key,
  company_id text not null references companies(id) on delete cascade,
  source     text not null check (source in ('operator','agent','document')),
  title      text not null,
  body       text not null default '',
  tags       text not null default '[]',
  created_at integer not null default (unixepoch())
);
create index if not exists idx_knowledge_company on knowledge_items (company_id);

create table if not exists integrations (
  id         text primary key,
  company_id text not null references companies(id) on delete cascade,
  key        text not null,
  status     text not null default 'not_configured'
             check (status in ('not_configured','connected','error')),
  config     text not null default '{}',
  unique (company_id, key)
);

create table if not exists webhook_events (
  id         text primary key,
  source     text not null,
  payload    text not null,
  handled_at integer
);
