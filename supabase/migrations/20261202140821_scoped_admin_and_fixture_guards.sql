-- Keep global administrator checks consistent and require approved role rows.
create or replace function public.is_app_admin() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles p where p.id=(select auth.uid()) and 'admin'=any(p.base_roles))
 or exists(select 1 from public.user_roles r where r.user_id=(select auth.uid()) and r.status='approved' and 'admin'=any(r.roles));
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path='' as $$ select public.is_app_admin(); $$;

-- Preserve the existing signature for policies, but match league grants by stable ID.
create or replace function public.has_permission(p_perm text,p_club uuid default null,p_league text default null)
returns boolean language sql stable security definer set search_path='' as $$
 select public.is_app_admin() or exists (
 select 1 from public.admin_grants g
 where g.user_id=(select auth.uid()) and g.permission=p_perm and g.revoked_at is null
 and (g.scope_type='global'
 or (g.scope_type='club' and p_club is not null and g.scope_value=p_club::text)
 or (g.scope_type='league' and p_league is not null and exists(select 1 from public.leagues l where l.name=p_league and l.id::text=g.scope_value))
 or (g.scope_type='region' and ((p_club is not null and g.scope_value=(select c.region from public.clubs c where c.id=p_club))
 or (p_league is not null and g.scope_value=(select l.region from public.leagues l where l.name=p_league)))))
 );
$$;

-- Non-global administrators may not move membership rows or edit protected roles.
create or replace function public.guard_membership_update() returns trigger
language plpgsql set search_path='' as $$
begin
 if (select auth.uid()) is null then return new; end if;
 if new.id is distinct from old.id or new.user_id is distinct from old.user_id or new.club_id is distinct from old.club_id then
 raise exception 'Membership identity cannot be changed'; end if;
 if not public.is_app_admin() and (
 old.roles && array['admin','regional_admin','club_secretary']::public.user_role[]
 or new.roles && array['admin','regional_admin','club_secretary']::public.user_role[]) then
 raise exception 'Only a global administrator may change protected membership roles'; end if;
 return new;
end;
$$;
create trigger guard_membership_update before update on public.user_roles for each row execute function public.guard_membership_update();

-- Make member removal a secretary/global-admin action even when manage_members is delegated.
create or replace function public.remove_club_member(p_membership_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare m record; caller uuid:=(select auth.uid()); actor text;
begin
 if caller is null then raise exception 'Please sign in'; end if;
 select * into m from public.user_roles where id=p_membership_id for update;
 if not found or m.club_id is null or m.status<>'approved' then raise exception 'Approved membership not found'; end if;
 if m.user_id=caller then raise exception 'You cannot remove yourself here'; end if;
 if not public.is_app_admin() then
   if not public.has_club_role(m.club_id,array['club_secretary']::public.user_role[]) then raise exception 'Only a club secretary or global administrator can remove members'; end if;
   if m.roles && array['club_secretary','admin','regional_admin']::public.user_role[] then raise exception 'Only a global administrator can remove protected roles'; end if;
 end if;
 delete from public.user_roles where id=m.id;
 select full_name into actor from public.profiles where id=caller;
 insert into public.audit_logs(actor_id,actor_name,action,entity_type,entity_id,details)
 values(caller,coalesce(actor,'Admin'),'remove_member','club_membership',m.id::text,'Removed user '||m.user_id::text||' from club '||m.club_id::text);
end;
$$;
revoke execute on function public.remove_club_member(uuid) from public,anon;
grant execute on function public.remove_club_member(uuid) to authenticated;

-- Scope-based editors may modify fixture details; delegated scorekeepers may only edit results.
create or replace function public.guard_fixture_update() returns trigger
language plpgsql set search_path='' as $$
declare uid uuid:=(select auth.uid()); old_editor boolean; new_editor boolean;
begin
 if uid is null then return new; end if;
 if new.id is distinct from old.id or new.created_by is distinct from old.created_by or new.event_type is distinct from old.event_type or new.created_at is distinct from old.created_at then
 raise exception 'Fixture identity cannot be changed'; end if;
 old_editor:=public.has_permission('manage_fixtures',old.club_id,old.competition)
   or public.has_club_role(old.club_id,array['club_secretary','manager']::public.user_role[]);
 new_editor:=public.has_permission('manage_fixtures',new.club_id,new.competition)
   or public.has_club_role(new.club_id,array['club_secretary','manager']::public.user_role[]);
 if (new.club_id,new.participating_club_ids,new.competition,new.title,new.event_date,new.event_timestamp,new.venue,new.venue_lat,new.venue_lng,new.scorekeeper_ids)
    is distinct from (old.club_id,old.participating_club_ids,old.competition,old.title,old.event_date,old.event_timestamp,old.venue,old.venue_lat,old.venue_lng,old.scorekeeper_ids)
    and not (old_editor and new_editor) then raise exception 'Fixture details require permission in both the existing and proposed scope'; end if;
 if new.club_id is distinct from old.club_id and not (public.has_permission('manage_fixtures',old.club_id,old.competition) and public.has_permission('manage_fixtures',new.club_id,new.competition)) then
 raise exception 'Only a scoped fixture administrator can transfer a host club'; end if;
 if (new.is_live,new.score_mode,new.result_summary,new.individual_scores,new.match_report,new.scoresheet_urls)
    is distinct from (old.is_live,old.score_mode,old.result_summary,old.individual_scores,old.match_report,old.scoresheet_urls)
    and not (old_editor or coalesce(uid=any(old.scorekeeper_ids),false)) then raise exception 'Score editing not permitted'; end if;
 if new.notification_sent_at is distinct from old.notification_sent_at and not (old_editor or public.has_permission('send_notifications',old.club_id,old.competition)) then
 raise exception 'Notification permission required'; end if;
 return new;
end;
$$;
create trigger guard_fixture_update before update on public.club_events for each row execute function public.guard_fixture_update();
alter policy "Update events" on public.club_events
using (public.has_permission('manage_fixtures',club_id,competition) or public.has_club_role(club_id,array['club_secretary','manager']::public.user_role[]) or (select auth.uid())=any(scorekeeper_ids) or public.has_permission('send_notifications',club_id,competition))
with check (public.has_permission('manage_fixtures',club_id,competition) or public.has_club_role(club_id,array['club_secretary','manager']::public.user_role[]) or (select auth.uid())=any(scorekeeper_ids) or public.has_permission('send_notifications',club_id,competition));
alter policy "Delete events" on public.club_events using (public.has_permission('manage_fixtures',club_id,competition) or (created_by=(select auth.uid()) and public.has_club_role(club_id,array['club_secretary','manager']::public.user_role[])));
alter policy "Create events" on public.club_events with check (created_by=(select auth.uid()) and (public.has_permission('manage_fixtures',club_id,competition) or public.has_club_role(club_id,array['club_secretary','manager']::public.user_role[])));

-- Prevent direct clients from inserting a suggestion in a dismissed state.
alter policy "Anyone can submit suggestions" on public.app_suggestions with check (status='open' and dismissed_at is null and dismissed_by is null and user_id is not distinct from (select auth.uid()));
-- Contact box ownership must remain tied to the same seller after an update.
alter policy "Sellers update own listing contact" on public.listing_contacts with check ((select auth.uid())=seller_id and exists(select 1 from public.marketplace_listings l where l.id=listing_id and l.seller_id=(select auth.uid())));
