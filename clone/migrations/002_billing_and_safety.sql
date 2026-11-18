-- Subscriptions, transactional email outbox, and dead-letter job queue.

create table if not exists subscriptions (
  company_id             text primary key references companies(id) on delete cascade,
  stripe_customer_id     text unique,
  stripe_subscription_id text unique,
  plan                   text not null default 'free' check (plan in ('free','pro','business')),
  status                 text not null default 'free'
                         check (status in ('free','trialing','active','past_due','canceled')),
  current_period_end     integer,
  cancel_at_period_end   integer not null default 0,
  updated_at             integer not null default (unixepoch())
);

create table if not exists email_outbox (
  id          text primary key,
  purpose     text not null,
  recipient   text not null,
  subject     text not null,
  action_path text,
  status      text not null default 'queued' check (status in ('queued','sent','dev_local','failed')),
  created_at  integer not null default (unixepoch())
);

create table if not exists job_failures (
  id         text primary key,
  job_name   text not null,
  target_id  text,
  attempts   integer not null default 1,
  error      text not null,
  created_at integer not null default (unixepoch())
);
