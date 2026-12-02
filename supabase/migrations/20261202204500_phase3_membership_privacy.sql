begin;

-- Keep the public leaders projection for the club directory. Roster rows are
-- private to the account, approved teammates, and authorised club managers.
drop policy "Public read user roles" on public.user_roles;
create policy "Read memberships within scope" on public.user_roles
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.is_app_admin())
    or (status = 'approved' and public.is_approved_club_member(club_id))
    or public.has_club_role(club_id, array['club_secretary','manager']::public.user_role[])
    or public.has_permission('manage_members', club_id, null)
  );

-- Keep anon's table grant because existing public policies on other tables
-- reference user_roles. RLS now returns zero rows to anon.
revoke select on public.profiles_public from public, anon, authenticated;

-- Consolidate permissive policies. The former INSERT policy allowed writes
-- with any author ID. The SELECT policy now matches the role-targeted UI.
drop policy "Club leaders post announcements" on public.club_announcements;
drop policy "Allow club leaders to insert announcements" on public.club_announcements;
drop policy "Delegated admins post announcements" on public.club_announcements;
create policy "Publish announcements as self" on public.club_announcements
  for insert to authenticated with check (
    author_id = (select auth.uid())
    and (
      public.has_club_role(club_id, array['club_secretary','manager']::public.user_role[])
      or public.has_permission('send_notifications', club_id, null)
    )
  );

drop policy "Approved club members view announcements" on public.club_announcements;
drop policy "Delegated admins read announcements" on public.club_announcements;
create policy "Read announcements within audience" on public.club_announcements
  for select to authenticated using (
    author_id = (select auth.uid())
    or public.has_permission('send_notifications', club_id, null)
    or public.has_club_role(club_id, array['club_secretary','manager']::public.user_role[])
    or exists (
      select 1 from public.user_roles as membership
      where membership.user_id = (select auth.uid())
        and membership.club_id = club_announcements.club_id
        and membership.status = 'approved'
        and membership.roles::text[] && club_announcements.target_roles
    )
  );

-- Only approved participants can respond, including members of an away club.
-- A member can view their own response and responses from their own team.
drop policy "Club members view own club availability" on public.event_availability;
drop policy "Club members set own availability" on public.event_availability;
drop policy "Club members update own availability" on public.event_availability;

create policy "Read own or teammate availability" on public.event_availability
  for select to authenticated using (
    user_id = (select auth.uid())
    or (select public.is_app_admin())
    or exists (
      select 1 from public.club_events as event
      join public.user_roles as teammate
        on teammate.club_id = event.club_id or teammate.club_id = any(event.participating_club_ids)
      where event.id = event_availability.event_id
        and teammate.user_id = event_availability.user_id
        and teammate.status = 'approved'
        and public.is_approved_club_member(teammate.club_id)
    )
  );

create policy "Set own event availability" on public.event_availability
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.club_events as event
      join public.user_roles as membership
        on membership.club_id = event.club_id or membership.club_id = any(event.participating_club_ids)
      where event.id = event_availability.event_id
        and membership.user_id = (select auth.uid())
        and membership.status = 'approved'
    )
  );

create policy "Update own event availability" on public.event_availability
  for update to authenticated using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.club_events as event
      join public.user_roles as membership
        on membership.club_id = event.club_id or membership.club_id = any(event.participating_club_ids)
      where event.id = event_availability.event_id
        and membership.user_id = (select auth.uid())
        and membership.status = 'approved'
    )
  );

create function public.guard_availability_identity()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.id, new.event_id, new.user_id) is distinct from (old.id, old.event_id, old.user_id) then
    raise exception 'Availability response identity cannot be changed';
  end if;
  return new;
end;
$$;
revoke execute on function public.guard_availability_identity() from public, anon, authenticated;
create trigger guard_availability_identity before update on public.event_availability
  for each row execute function public.guard_availability_identity();

-- Create a club-first lookup to complement the existing user-first unique key.
create index user_roles_club_status_idx on public.user_roles (club_id, status);
create index club_announcements_author_club_created_idx
  on public.club_announcements (author_id, club_id, created_at desc, id desc);

commit;
