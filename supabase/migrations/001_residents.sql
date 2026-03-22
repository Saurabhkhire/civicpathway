-- Civic Pathways: residents table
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

-- Enable realtime (Supabase)
alter publication supabase_realtime add table residents;
