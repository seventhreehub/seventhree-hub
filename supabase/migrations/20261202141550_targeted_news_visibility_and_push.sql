-- Existing news remains public; targeted news is private at the data API.
alter table public.news_posts
  add column audience_type text not null default 'public',
  add column audience_user_ids uuid[] not null default '{}',
  add column audience_club_ids uuid[] not null default '{}',
  add column audience_roles text[] not null default '{}',
  add constraint news_audience_shape check (
    (audience_type in ('public','members') and cardinality(audience_user_ids)=0 and cardinality(audience_club_ids)=0 and cardinality(audience_roles)=0)
    or (audience_type='users' and cardinality(audience_user_ids) between 1 and 200 and array_position(audience_user_ids,null) is null and cardinality(audience_club_ids)=0 and cardinality(audience_roles)=0)
    or (audience_type='clubs' and cardinality(audience_club_ids) between 1 and 200 and array_position(audience_club_ids,null) is null and cardinality(audience_user_ids)=0 and cardinality(audience_roles)=0)
    or (audience_type='roles' and cardinality(audience_roles) between 1 and 5 and array_position(audience_roles,null) is null and audience_roles <@ array['rider','volunteer','spectator','manager','club_secretary']::text[] and cardinality(audience_user_ids)=0 and cardinality(audience_club_ids)=0)
  );
alter policy "Anyone can read news" on public.news_posts using (
  audience_type='public'
  or ((select auth.uid()) is not null and (
    author_id=(select auth.uid()) or public.is_app_admin()
    or audience_type='members'
    or (audience_type='users' and (select auth.uid())=any(audience_user_ids))
    or (audience_type='clubs' and exists(
      select 1 from public.user_roles r where r.user_id=(select auth.uid()) and r.status='approved' and r.club_id=any(audience_club_ids)))
    or (audience_type='roles' and (
      exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.base_roles::text[] && audience_roles)
      or exists(select 1 from public.user_roles r where r.user_id=(select auth.uid()) and r.status='approved' and r.roles::text[] && audience_roles)
    ))
  ))
);
-- Only the trusted server may claim a post for notification delivery.
create table public.news_push_claims (
  news_id uuid primary key references public.news_posts(id) on delete cascade,
  claimed_at timestamptz not null default now()
);
alter table public.news_push_claims enable row level security;
revoke all on public.news_push_claims from public,anon,authenticated,service_role;
grant insert on public.news_push_claims to service_role;

-- Server-only audience resolution. Match the recipient rules above; author/admin
-- access to review a post does not automatically make them a push recipient.
create function public.news_push_tokens(p_news_id uuid)
returns table(token text)
language sql stable security invoker set search_path='' as $$
  select distinct p.expo_push_token as token
  from public.news_posts n cross join public.profiles p
  where n.id=p_news_id and p.expo_push_token is not null and p.notify_announcements is distinct from false
  and (
    n.audience_type in ('public','members')
    or (n.audience_type='users' and p.id=any(n.audience_user_ids))
    or (n.audience_type='clubs' and exists(select 1 from public.user_roles r where r.user_id=p.id and r.status='approved' and r.club_id=any(n.audience_club_ids)))
    or (n.audience_type='roles' and (p.base_roles::text[] && n.audience_roles or exists(select 1 from public.user_roles r where r.user_id=p.id and r.status='approved' and r.roles::text[] && n.audience_roles)))
  )
  order by token;
$$;
revoke execute on function public.news_push_tokens(uuid) from public,anon,authenticated;
grant execute on function public.news_push_tokens(uuid) to service_role;
