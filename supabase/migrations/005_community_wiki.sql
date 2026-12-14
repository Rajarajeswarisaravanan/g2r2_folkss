-- ============================================================================
-- G2R2 Folks PWA - Migration 005: Community Wiki (Lagoon & Sunset)
-- ============================================================================
-- Creates clean relational tables and private storage for the rebuilt
-- Community Wiki (`wiki_posts`, `wiki_post_likes`, `wiki_comments`, and
-- bucket `community-files`).
--
-- Run in Supabase Dashboard -> SQL Editor:
-- https://supabase.com/dashboard/project/abddbsfuxbdlgrqkwcai/sql
-- ============================================================================

create extension if not exists pgcrypto;

-- Remove obsolete legacy Wiki tables and functions
drop function if exists public.accept_edit_request(uuid, text) cascade;
drop function if exists public.decline_edit_request(uuid, text) cascade;
drop function if exists public.is_wiki_admin() cascade;

drop table if exists public.wiki_edit_requests cascade;
drop table if exists public.wiki_versions cascade;
drop table if exists public.wiki_attachments cascade;
drop table if exists public.wiki_articles cascade;

-- ----------------------------------------------------------------------------
-- 1. WIKI_POSTS TABLE
-- ----------------------------------------------------------------------------
create table if not exists public.wiki_posts (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  author_name text not null,
  author_role text not null default 'student',
  title text not null,
  content text not null,
  category text not null check (
    category in (
      'Programming',
      'AI & Machine Learning',
      'Cybersecurity',
      'Cloud Computing',
      'Full Stack Development',
      'Interview Preparation',
      'Learning Resources',
      'General Discussion'
    )
  ),
  attachment_url text,
  attachment_name text,
  attachment_size integer,
  attachment_mime text,
  likes_count integer not null default 0,
  comments_count integer not null default 0,
  trend_score double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_wiki_posts_created_at on public.wiki_posts (created_at desc);
create index if not exists idx_wiki_posts_trend_score on public.wiki_posts (trend_score desc, created_at desc);
create index if not exists idx_wiki_posts_category on public.wiki_posts (category);
create index if not exists idx_wiki_posts_user_id on public.wiki_posts (user_id);

-- ----------------------------------------------------------------------------
-- 2. WIKI_POST_LIKES TABLE (one like per user per post)
-- ----------------------------------------------------------------------------
create table if not exists public.wiki_post_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.wiki_posts(id) on delete cascade,
  user_id text not null,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create index if not exists idx_wiki_post_likes_post_id on public.wiki_post_likes (post_id);
create index if not exists idx_wiki_post_likes_user_id on public.wiki_post_likes (user_id);

-- ----------------------------------------------------------------------------
-- 3. WIKI_COMMENTS TABLE (chronological with nested replies)
-- ----------------------------------------------------------------------------
create table if not exists public.wiki_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.wiki_posts(id) on delete cascade,
  parent_id uuid references public.wiki_comments(id) on delete cascade,
  user_id text not null,
  author_name text not null,
  author_role text not null default 'student',
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_wiki_comments_post_id on public.wiki_comments (post_id, created_at asc);
create index if not exists idx_wiki_comments_parent_id on public.wiki_comments (parent_id);

-- ----------------------------------------------------------------------------
-- 4. TRIGGERS FOR COUNTS, TREND SCORE & EDITED TIMESTAMPS
-- ----------------------------------------------------------------------------
create or replace function public.wiki_compute_trend_score(
  likes integer,
  comments integer,
  created timestamptz
)
returns double precision
language sql
immutable
as $$
  select (
    (coalesce(likes, 0) * 3.0) + (coalesce(comments, 0) * 5.0) + 1.0
  ) / power(
    greatest(1.0, (extract(epoch from (now() - coalesce(created, now()))) / 3600.0) + 2.0),
    1.15
  );
$$;

create or replace function public.wiki_posts_before_save()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    if new.created_at is null then
      new.created_at := now();
    end if;
    if new.updated_at is null then
      new.updated_at := new.created_at;
    end if;
  elsif tg_op = 'UPDATE' then
    if new.title is distinct from old.title
       or new.content is distinct from old.content
       or new.category is distinct from old.category
       or new.attachment_url is distinct from old.attachment_url then
      new.updated_at := now();
    end if;
  end if;

  new.trend_score := public.wiki_compute_trend_score(
    new.likes_count,
    new.comments_count,
    new.created_at
  );
  return new;
end;
$$;

drop trigger if exists trg_wiki_posts_before_save on public.wiki_posts;
create trigger trg_wiki_posts_before_save
  before insert or update on public.wiki_posts
  for each row execute function public.wiki_posts_before_save();

create or replace function public.wiki_sync_post_metrics()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_post_id uuid;
  v_likes integer;
  v_comments integer;
begin
  target_post_id := coalesce(new.post_id, old.post_id);
  if target_post_id is null then
    return null;
  end if;

  select count(*)::integer into v_likes
  from public.wiki_post_likes
  where post_id = target_post_id;

  select count(*)::integer into v_comments
  from public.wiki_comments
  where post_id = target_post_id;

  update public.wiki_posts
  set
    likes_count = v_likes,
    comments_count = v_comments,
    trend_score = public.wiki_compute_trend_score(v_likes, v_comments, created_at)
  where id = target_post_id;

  return null;
end;
$$;

drop trigger if exists trg_wiki_likes_sync on public.wiki_post_likes;
create trigger trg_wiki_likes_sync
  after insert or delete on public.wiki_post_likes
  for each row execute function public.wiki_sync_post_metrics();

drop trigger if exists trg_wiki_comments_sync on public.wiki_comments;
create trigger trg_wiki_comments_sync
  after insert or delete on public.wiki_comments
  for each row execute function public.wiki_sync_post_metrics();

create or replace function public.wiki_comments_before_update()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_wiki_comments_before_update on public.wiki_comments;
create trigger trg_wiki_comments_before_update
  before update on public.wiki_comments
  for each row execute function public.wiki_comments_before_update();

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY POLICIES
-- ----------------------------------------------------------------------------
alter table public.wiki_posts enable row level security;
alter table public.wiki_post_likes enable row level security;
alter table public.wiki_comments enable row level security;

drop policy if exists "wiki_posts_public_select" on public.wiki_posts;
create policy "wiki_posts_public_select"
  on public.wiki_posts for select to anon, authenticated using (true);

drop policy if exists "wiki_posts_public_insert" on public.wiki_posts;
create policy "wiki_posts_public_insert"
  on public.wiki_posts for insert to anon, authenticated with check (true);

drop policy if exists "wiki_posts_public_update" on public.wiki_posts;
create policy "wiki_posts_public_update"
  on public.wiki_posts for update to anon, authenticated using (true) with check (true);

drop policy if exists "wiki_posts_public_delete" on public.wiki_posts;
create policy "wiki_posts_public_delete"
  on public.wiki_posts for delete to anon, authenticated using (true);

drop policy if exists "wiki_post_likes_public_select" on public.wiki_post_likes;
create policy "wiki_post_likes_public_select"
  on public.wiki_post_likes for select to anon, authenticated using (true);

drop policy if exists "wiki_post_likes_public_insert" on public.wiki_post_likes;
create policy "wiki_post_likes_public_insert"
  on public.wiki_post_likes for insert to anon, authenticated with check (true);

drop policy if exists "wiki_post_likes_public_delete" on public.wiki_post_likes;
create policy "wiki_post_likes_public_delete"
  on public.wiki_post_likes for delete to anon, authenticated using (true);

drop policy if exists "wiki_comments_public_select" on public.wiki_comments;
create policy "wiki_comments_public_select"
  on public.wiki_comments for select to anon, authenticated using (true);

drop policy if exists "wiki_comments_public_insert" on public.wiki_comments;
create policy "wiki_comments_public_insert"
  on public.wiki_comments for insert to anon, authenticated with check (true);

drop policy if exists "wiki_comments_public_update" on public.wiki_comments;
create policy "wiki_comments_public_update"
  on public.wiki_comments for update to anon, authenticated using (true) with check (true);

drop policy if exists "wiki_comments_public_delete" on public.wiki_comments;
create policy "wiki_comments_public_delete"
  on public.wiki_comments for delete to anon, authenticated using (true);

-- ----------------------------------------------------------------------------
-- 6. PRIVATE STORAGE BUCKET: community-files
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'community-files',
  'community-files',
  false,
  10485760,
  array[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain'
  ]
)
on conflict (id) do update
set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "community_files_read" on storage.objects;
create policy "community_files_read"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'community-files');

drop policy if exists "community_files_insert" on storage.objects;
create policy "community_files_insert"
  on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'community-files');

drop policy if exists "community_files_update" on storage.objects;
create policy "community_files_update"
  on storage.objects for update to anon, authenticated
  using (bucket_id = 'community-files')
  with check (bucket_id = 'community-files');

drop policy if exists "community_files_delete" on storage.objects;
create policy "community_files_delete"
  on storage.objects for delete to anon, authenticated
  using (bucket_id = 'community-files');

-- ----------------------------------------------------------------------------
-- 7. REALTIME PUBLICATION
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'wiki_posts'
  ) then
    alter publication supabase_realtime add table public.wiki_posts;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'wiki_post_likes'
  ) then
    alter publication supabase_realtime add table public.wiki_post_likes;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'wiki_comments'
  ) then
    alter publication supabase_realtime add table public.wiki_comments;
  end if;
end $$;
