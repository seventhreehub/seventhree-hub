-- A verified database operator opens one transaction, then switches DOWN to
-- authenticated for the existing row policies, guard triggers and checked RPCs.
create function competition_private.begin_championship_work(p_actor uuid,p_reason text)
returns void language plpgsql security invoker set search_path='' as $$
begin
  if session_user <> 'postgres' or current_user <> 'postgres' or p_actor is null
     or coalesce(length(btrim(p_reason)),0) not between 8 and 300 then
    raise exception using errcode='42501',message='A named central operator and work reference are required';
  end if;
  perform set_config('request.jwt.claim.sub',p_actor::text,true);
  if public.is_app_admin() is not true then
    raise exception using errcode='42501',message='Invalid central operator';
  end if;
  perform set_config('sth.championship_operator',p_actor::text,true);
  insert into public.audit_logs(actor_id,actor_name,action,entity_type,entity_id,details)
    values(p_actor,'Central operator','begin_championship_work','championship_session',txid_current()::text,btrim(p_reason));
end;
$$;
revoke all on function competition_private.begin_championship_work(uuid,text)
  from public,anon,authenticated,service_role;

-- session_user survives SECURITY DEFINER. PostgREST connects as authenticator,
-- so a JWT (even a Global Admin JWT) cannot open or impersonate this session.
create or replace function competition_private.has_championship_scope(
  p_permission text,p_edition uuid,p_country text,p_region text,p_league uuid,p_club uuid
) returns boolean language sql stable security definer set search_path='' as $$
  select coalesce(session_user='postgres'
    and current_setting('sth.championship_operator',true) = auth.uid()::text
    and public.is_app_admin(),false);
$$;

alter policy "Global administrators manage series" on public.championship_series
  using (competition_private.has_championship_scope('manage_championships',null,null,null,null,null))
  with check (competition_private.has_championship_scope('manage_championships',null,null,null,null,null));
alter policy "Organisers register competition teams" on public.competition_teams
  with check (competition_private.has_championship_scope('manage_championship_entries',edition_id,null,null,null,null));

-- A fixture editor can still score a linked meeting but cannot reschedule it.
create function competition_private.require_schedule_operator() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if (old.event_date,old.event_timestamp,old.event_timezone,old.timezone_review_reason,old.venue,old.event_type)
     is distinct from (new.event_date,new.event_timestamp,new.event_timezone,new.timezone_review_reason,new.venue,new.event_type)
     and exists(select from public.championship_meetings where event_id=old.id)
     and not competition_private.has_championship_scope('manage_championships',null,null,null,null,null)
    then raise exception using errcode='42501',message='Contact SevenThree Hub to change the championship schedule'; end if;
  return new;
end;
$$;
revoke all on function competition_private.require_schedule_operator() from public,anon,authenticated,service_role;
create trigger require_championship_schedule_operator after update on public.club_events
  for each row execute function competition_private.require_schedule_operator();

-- Keep a work reference plus record identifiers, never private rider labels.
create trigger audit_central_draw after insert or update or delete on public.championship_draws
  for each row execute function competition_private.audit_competition_resource();
create trigger audit_central_edition after insert or update of name,starts_on,ends_on,description on public.championship_editions
  for each row execute function competition_private.audit_competition_resource();
create trigger audit_central_team after insert on public.competition_teams
  for each row execute function competition_private.audit_competition_resource();

with retired as (
  update public.admin_grants set revoked_at=now()
  where revoked_at is null and permission in ('manage_championships','manage_championship_entries',
    'publish_championship_results','confirm_championship_progression')
  returning id,permission
)
insert into public.audit_logs(actor_name,action,entity_type,entity_id,details)
select 'QA-042 migration','retire_championship_grant','admin_grant',id::text,permission from retired;
alter table public.admin_grants add constraint no_active_championship_grants
  check (revoked_at is not null or permission not in ('manage_championships','manage_championship_entries',
    'publish_championship_results','confirm_championship_progression'));
