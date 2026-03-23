-- Civic Pathways — local PostgreSQL (no Supabase). Apply with: npm run db:local:apply
-- Or: psql $DATABASE_URL -f local-db/schema.sql

create extension if not exists "pgcrypto";

create table if not exists residents (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  email           text not null,
  phone           text,
  zip             text not null,
  issue           text,
  issue_detail    text,
  urgency         integer default 3 check (urgency between 1 and 5),
  engagement_types text[] default '{}',
  availability    text,
  skills          text[] default '{}',
  pathway         text,
  status          text default 'new' check (status in ('new','contacted','active')),
  assigned_role   text,
  tags            text[] default '{}',
  notes           text,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists residents_updated_at on residents;
create trigger residents_updated_at
  before update on residents
  for each row execute function update_updated_at();

create table if not exists events (
  id              uuid primary key default gen_random_uuid(),
  title           text not null,
  description     text,
  status          text default 'draft' check (status in ('draft','scheduled','completed','cancelled')),
  event_starts_at timestamptz,
  location        text,
  zip             text,
  ai_suggested    boolean default false,
  source_resident_id uuid references public.residents(id) on delete set null,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

create or replace function events_set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists events_updated_at on events;
create trigger events_updated_at
  before update on events
  for each row execute function events_set_updated_at();

create table if not exists event_signups (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.events(id) on delete cascade,
  resident_id uuid not null references public.residents(id) on delete cascade,
  role        text not null check (role in ('organizer','volunteer')),
  created_at  timestamptz default now(),
  unique (event_id, resident_id)
);

create index if not exists idx_event_signups_event on public.event_signups(event_id);
create index if not exists idx_event_signups_resident on public.event_signups(resident_id);
