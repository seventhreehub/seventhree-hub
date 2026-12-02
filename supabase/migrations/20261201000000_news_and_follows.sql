-- ALREADY APPLIED to the live project by Claude on 2 Dec 2026. Do NOT run it again.
-- News & Notices (posted by admins) and club follows.

create or replace function public.is_regional_or_app_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_app_admin()
      or exists (select 1 from public.user_roles
                 where user_id = (select auth.uid()) and status = 'approved' and 'regional_admin' = any(roles))
      or exists (select 1 from public.profiles
                 where id = (select auth.uid()) and 'regional_admin' = any(base_roles));
$$;
revoke execute on function public.is_regional_or_app_admin() from public, anon;
grant execute on function public.is_regional_or_app_admin() to authenticated;

create table if not exists public.news_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references auth.users(id) on delete set null,
  category text not null default 'General' check (category in ('General','Rules','Events','Cancellations')),
  title text not null check (char_length(title) between 1 and 120),
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists news_posts_created_idx on public.news_posts (created_at desc);
alter table public.news_posts enable row level security;

create policy "Anyone can read news"
  on public.news_posts for select
  to anon, authenticated
  using (true);

create policy "Regional and global admins post news"
  on public.news_posts for insert
  to authenticated
  with check ((select auth.uid()) = author_id and public.is_regional_or_app_admin());

create policy "Authors or global admins delete news"
  on public.news_posts for delete
  to authenticated
  using (public.is_regional_or_app_admin() and ((select auth.uid()) = author_id or public.is_app_admin()));

grant select on public.news_posts to anon, authenticated;
grant insert, delete on public.news_posts to authenticated;
grant select on public.news_posts to service_role;

create table if not exists public.club_follows (
  user_id uuid not null references auth.users(id) on delete cascade,
  club_id uuid not null references public.clubs(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, club_id)
);
alter table public.club_follows enable row level security;

create policy "Users read own follows"
  on public.club_follows for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users add own follows"
  on public.club_follows for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users remove own follows"
  on public.club_follows for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, delete on public.club_follows to authenticated;

-- Server function needs to read every member's notification token for news pushes
grant select (id, expo_push_token, notify_announcements) on public.profiles to service_role;
