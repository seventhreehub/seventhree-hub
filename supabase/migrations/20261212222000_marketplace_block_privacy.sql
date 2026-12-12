-- Member-only marketplace surfaces. The caller may only check their own
-- relationship, never enumerate someone else's blocks or see the direction.
create function app_private.marketplace_interaction_allowed(other_member uuid)
returns boolean language sql stable security definer set search_path='' as $$
  select auth.uid() is not null and other_member is not null and not exists (
    select 1 from public.user_blocks b where
      (b.blocker_id=auth.uid() and b.blocked_id=other_member)
      or (b.blocker_id=other_member and b.blocked_id=auth.uid())
  );
$$;
revoke all on function app_private.marketplace_interaction_allowed(uuid) from public,anon,service_role;
grant execute on function app_private.marketplace_interaction_allowed(uuid) to authenticated;

-- Keep existing ownership, author and moderator checks. These additional
-- restrictions must also hold if a permissive policy is added later.
create policy "Respect blocks on seller contacts" on public.listing_contacts
  as restrictive for select to authenticated
  using (app_private.marketplace_interaction_allowed(seller_id));
create policy "Respect blocks on listing conversations" on public.marketplace_comments
  as restrictive for select to authenticated
  using (app_private.marketplace_interaction_allowed(author_id)
    and exists (select 1 from public.marketplace_listings l where l.id=listing_id
      and app_private.marketplace_interaction_allowed(l.seller_id)));
create policy "Respect blocks when commenting on a listing" on public.marketplace_comments
  as restrictive for insert to authenticated
  with check (exists (select 1 from public.marketplace_listings l where l.id=listing_id
    and app_private.marketplace_interaction_allowed(l.seller_id)));
