-- The anonymous role has no access to profiles, so its policy must not
-- reference that table, even in a branch which cannot be true for a guest.
alter policy "Anyone can read news" on public.news_posts to anon using (audience_type='public');
create policy "Members read eligible news" on public.news_posts
for select to authenticated using (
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