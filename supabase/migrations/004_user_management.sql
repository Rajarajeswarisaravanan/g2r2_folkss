-- ============================================================================
-- G2R2 Folks PWA - Migration 004: Dedicated User Management Table
-- ============================================================================
-- Stores the single Admin account and all Students (CSV/Excel uploads & manual
-- entries) in a dedicated table `public.user_management` while keeping existing
-- `public.app_state` data intact and synced.
--
-- Run this in Supabase Dashboard -> SQL Editor:
-- https://supabase.com/dashboard/project/abddbsfuxbdlgrqkwcai/sql
-- ============================================================================

create table if not exists public.user_management (
  id text primary key,
  role text not null default 'student' check (role in ('admin', 'student')),
  dno text,
  username text,
  name text not null,
  password text not null,
  email text,
  college text default 'Cohort 2026',
  group_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keep at most one admin row and index student D.No lookups
create unique index if not exists idx_user_management_single_admin
  on public.user_management (role)
  where role = 'admin';

create index if not exists idx_user_management_role_dno
  on public.user_management (role, upper(dno));

-- Enable Row Level Security (RLS)
alter table public.user_management enable row level security;

drop policy if exists "Allow public read of user_management" on public.user_management;
create policy "Allow public read of user_management"
  on public.user_management
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Allow public insert of user_management" on public.user_management;
create policy "Allow public insert of user_management"
  on public.user_management
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Allow public update of user_management" on public.user_management;
create policy "Allow public update of user_management"
  on public.user_management
  for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Allow public delete of user_management" on public.user_management;
create policy "Allow public delete of user_management"
  on public.user_management
  for delete
  to anon, authenticated
  using (true);

-- Enable Realtime updates for user_management idempotently
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'user_management'
  ) then
    alter publication supabase_realtime add table public.user_management;
  end if;
end $$;

-- Backfill Admin from existing app_state (if present), or ensure default Admin row exists
insert into public.user_management (
  id, role, dno, username, name, password, email, college, group_ids, updated_at
)
select
  coalesce(nullif(data->'item'->>'id', ''), 'admin-default'),
  'admin',
  null,
  coalesce(nullif(data->'item'->>'username', ''), 'admin'),
  coalesce(nullif(data->'item'->>'name', ''), 'Program Admin'),
  coalesce(data->'item'->>'password', 'admin123'),
  coalesce(nullif(data->'item'->>'email', ''), 'admin@g2r2.edu'),
  'Administration',
  '[]'::jsonb,
  coalesce(updated_at, now())
from public.app_state
where id = 'adminConfig:default'
  and not exists (select 1 from public.user_management where role = 'admin')
on conflict (id) do nothing;

insert into public.user_management (
  id, role, dno, username, name, password, email, college, group_ids
)
select
  'admin-default',
  'admin',
  null,
  'admin',
  'Program Admin',
  'admin123',
  'admin@g2r2.edu',
  'Administration',
  '[]'::jsonb
where not exists (select 1 from public.user_management where role = 'admin')
on conflict (id) do nothing;

-- Backfill active Students from existing app_state rows
insert into public.user_management (
  id, role, dno, username, name, password, email, college, group_ids, updated_at
)
select
  coalesce(nullif(data->'item'->>'id', ''), split_part(id, ':', 2)),
  'student',
  nullif(upper(trim(coalesce(data->'item'->>'dno', ''))), ''),
  null,
  coalesce(nullif(data->'item'->>'name', ''), 'Student'),
  coalesce(data->'item'->>'password', ''),
  coalesce(data->'item'->>'email', ''),
  coalesce(nullif(data->'item'->>'college', ''), 'Cohort 2026'),
  coalesce(data->'item'->'groupIds', '[]'::jsonb),
  coalesce(updated_at, now())
from public.app_state
where id like 'student:%'
  and coalesce((data->>'deleted')::boolean, false) = false
  and data->'item' is not null
on conflict (id) do nothing;
