-- Done for You offer intake (recon S20/S21/F07; DDL mirrored from
-- replica/schema.sql). Public lead capture: prospects submit before signup,
-- so no company/owner row. Access: operator-only read through lib/data.ts.
create table if not exists build_requests (
  id           text primary key,
  name         text not null,
  email        text not null,
  company_name text not null,
  team_size    text not null
               check (team_size in ('just_me','2_5','6_15','16_50','50_plus')),
  note         text not null default '',
  source       text not null default 'dfy_form',
  status       text not null default 'new'
               check (status in ('new','replied','booked','won','archived')),
  created_at   integer not null default (unixepoch()),
  updated_at   integer not null default (unixepoch())
);
create index if not exists idx_build_requests_status
  on build_requests (status, created_at);
create unique index if not exists idx_build_requests_open_email
  on build_requests (lower(email))
  where status in ('new','replied','booked');
