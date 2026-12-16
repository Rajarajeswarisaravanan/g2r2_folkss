-- Allow users to add their own custom categories on wiki_posts
alter table public.wiki_posts
  drop constraint if exists wiki_posts_category_check;
