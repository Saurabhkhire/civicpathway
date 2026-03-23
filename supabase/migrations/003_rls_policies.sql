-- Row Level Security: allow anon (used by server with SUPABASE_ANON_KEY) full access.
-- Run if the dashboard enabled RLS without policies (empty reads). Service role bypasses RLS.
-- Tighten policies when you add real auth.

alter table public.residents enable row level security;
drop policy if exists "civic_residents_all" on public.residents;
create policy "civic_residents_all" on public.residents for all using (true) with check (true);

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'events'
  ) then
    execute 'alter table public.events enable row level security';
    execute 'drop policy if exists "civic_events_all" on public.events';
    execute 'create policy "civic_events_all" on public.events for all using (true) with check (true)';
  end if;
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'event_signups'
  ) then
    execute 'alter table public.event_signups enable row level security';
    execute 'drop policy if exists "civic_event_signups_all" on public.event_signups';
    execute 'create policy "civic_event_signups_all" on public.event_signups for all using (true) with check (true)';
  end if;
end $$;
