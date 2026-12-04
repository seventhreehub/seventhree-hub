-- is_admin() delegates to the canonical is_app_admin() check. Preserve the
-- announcement author's access and the existing approved club-leader roles.
drop policy "Allow author or club leaders to delete announcements" on public.club_announcements;
drop policy "Club leaders delete announcements" on public.club_announcements;

create policy "Authors and authorised leaders delete announcements"
  on public.club_announcements for delete to authenticated
  using (
    author_id = (select auth.uid())
    or (select public.is_app_admin())
    or public.has_club_role(club_id, array['club_secretary', 'manager', 'admin']::public.user_role[])
  );

drop policy "Sellers and admins can update listings" on public.marketplace_listings;
drop policy "Sellers update own listings" on public.marketplace_listings;

create policy "Sellers and global admins update listings"
  on public.marketplace_listings for update to authenticated
  using (seller_id = (select auth.uid()) or (select public.is_app_admin()))
  with check (seller_id = (select auth.uid()) or (select public.is_app_admin()));
