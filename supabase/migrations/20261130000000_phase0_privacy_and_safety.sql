-- =====================================================================
-- SevenThree Hub: Phase 0 privacy + safety migration
-- ALREADY APPLIED to the live project by Claude on 30 Nov 2026.
-- Kept here as a record. Do NOT run it again.
-- =====================================================================

-- Helper: global admin by either route the app recognises
create or replace function public.is_app_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.user_roles where user_id = (select auth.uid()) and 'admin' = any(roles))
      or exists (select 1 from public.profiles where id = (select auth.uid()) and 'admin' = any(base_roles));
$$;
revoke execute on function public.is_app_admin() from public, anon;
grant execute on function public.is_app_admin() to authenticated;

-- 1. profiles: only your own row (or an admin) can be read directly.
drop policy if exists "Public read profiles" on public.profiles;
create policy "Read own profile or admin reads all"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id or public.is_app_admin());

-- 2a. Everyone (signed in) gets names + safe roles; admins also get email.
create or replace function public.app_list_profiles()
returns table (id uuid, full_name text, email text, base_roles text[])
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return;
  end if;
  if public.is_app_admin() then
    return query
      select p.id, p.full_name, p.email, p.base_roles::text[]
      from public.profiles p order by p.full_name;
  else
    return query
      select pp.id, pp.full_name, null::text, pp.base_roles
      from public.profiles_public pp order by pp.full_name;
  end if;
end;
$$;
revoke execute on function public.app_list_profiles() from public, anon;
grant execute on function public.app_list_profiles() to authenticated;

-- 2b. Signed-in users can get a seller's email for one listing (to contact them)
create or replace function public.get_seller_email(p_listing_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.email
  from public.marketplace_listings l
  join public.profiles p on p.id = l.seller_id
  where l.id = p_listing_id
    and (select auth.uid()) is not null;
$$;
revoke execute on function public.get_seller_email(uuid) from public, anon;
grant execute on function public.get_seller_email(uuid) to authenticated;

-- 3a. Reports
create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null,
  content_type text not null check (content_type in ('forum_thread','forum_post','marketplace_listing','marketplace_comment')),
  content_id uuid not null,
  reported_user_id uuid references auth.users(id) on delete set null,
  reason text not null,
  content_preview text,
  status text not null default 'open' check (status in ('open','actioned','dismissed')),
  created_at timestamptz not null default now(),
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz
);
create index if not exists content_reports_status_idx on public.content_reports (status, created_at desc);
alter table public.content_reports enable row level security;

create policy "Signed-in users file reports"
  on public.content_reports for insert
  to authenticated
  with check ((select auth.uid()) = reporter_id);

create policy "Admins read reports"
  on public.content_reports for select
  to authenticated
  using (public.is_app_admin());

create policy "Admins resolve reports"
  on public.content_reports for update
  to authenticated
  using (public.is_app_admin())
  with check (public.is_app_admin());

-- 3b. Blocks
create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.user_blocks enable row level security;

create policy "Users read own blocks"
  on public.user_blocks for select to authenticated
  using ((select auth.uid()) = blocker_id);
create policy "Users add own blocks"
  on public.user_blocks for insert to authenticated
  with check ((select auth.uid()) = blocker_id);
create policy "Users remove own blocks"
  on public.user_blocks for delete to authenticated
  using ((select auth.uid()) = blocker_id);

-- 3c. Delete rights (previously nobody could delete posts, threads or comments)
create policy "Authors or admins delete posts"
  on public.discussion_posts for delete to authenticated
  using ((select auth.uid()) = author_id or public.is_app_admin());
create policy "Authors or admins delete threads"
  on public.discussion_threads for delete to authenticated
  using ((select auth.uid()) = author_id or public.is_app_admin());
create policy "Authors or admins delete listing comments"
  on public.marketplace_comments for delete to authenticated
  using ((select auth.uid()) = author_id or public.is_app_admin());

-- 4. Account deletion helper: removes personal text left behind in logs.
--    Everything else is removed by ON DELETE CASCADE when the auth user is deleted.
create or replace function public.delete_user_data(uid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.audit_logs set actor_name = 'Deleted user' where actor_id = uid;
  update public.app_suggestions set sender_name = 'Deleted user', sender_email = null where user_id = uid;
  delete from public.content_reports where reporter_id = uid;
end;
$$;
revoke execute on function public.delete_user_data(uuid) from public, anon, authenticated;
grant execute on function public.delete_user_data(uuid) to service_role;
