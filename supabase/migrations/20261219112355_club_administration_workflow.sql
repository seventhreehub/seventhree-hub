-- Requires controlled admission and the Match Centre revisions.
alter table public.user_roles add column membership_revision integer not null default 0;

create table app_private.club_membership_history (
  id bigint generated always as identity primary key,
  membership_id uuid not null,
  club_id uuid not null references public.clubs(id) on delete cascade,
  member_id uuid references auth.users(id) on delete set null,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('requested','assigned','approved','returned_to_pending','roles_changed','withdrawn','declined','left','removed')),
  previous_status text,
  next_status text,
  previous_roles public.user_role[],
  next_roles public.user_role[],
  happened_at timestamptz not null default clock_timestamp()
);
alter table app_private.club_membership_history enable row level security;
revoke all on app_private.club_membership_history from public,anon,authenticated;
create index club_membership_history_club_idx on app_private.club_membership_history(club_id,id desc);

create function app_private.guard_membership_revision() returns trigger
language plpgsql set search_path='' as $$
begin
  if current_user in ('authenticated','anon') then
    if tg_op in ('UPDATE','DELETE') then
      raise exception 'Use the checked membership workflow' using errcode='42501';
    end if;
    if new.membership_revision<>0 or (not public.is_app_admin() and
      (new.user_id is distinct from auth.uid() or new.status<>'pending'
      or not (new.roles <@ '{rider,volunteer,spectator}'::public.user_role[]))) then
      raise exception 'Use a basic membership request' using errcode='42501';
    end if;
  end if;
  if tg_op='DELETE' then return old; end if;
  if tg_op='UPDATE' then
    new.membership_revision:=old.membership_revision+
      ((new.roles,new.status) is distinct from (old.roles,old.status))::integer;
  end if;
  return new;
end $$;
revoke all on function app_private.guard_membership_revision() from public,anon,authenticated;
create trigger zz_membership_revision before insert or update or delete on public.user_roles
  for each row execute function app_private.guard_membership_revision();

create function app_private.record_membership_activity() returns trigger
language plpgsql security definer set search_path='' as $$
declare previous public.user_roles; next_row public.user_roles; club uuid; subject uuid;
        actor uuid:=auth.uid(); event_action text;
begin
  if tg_op<>'INSERT' then previous:=old; end if;
  if tg_op<>'DELETE' then next_row:=new; end if;
  club:=coalesce(next_row.club_id,previous.club_id);
  subject:=coalesce(next_row.user_id,previous.user_id);
  -- Cascading account or club deletion must not recreate personal identifiers.
  if club is null or not exists(select from public.clubs where id=club)
     or not exists(select from auth.users where id=subject) then return null; end if;
  if tg_op='UPDATE' and (previous.roles,previous.status) is not distinct from (next_row.roles,next_row.status) then
    return null;
  end if;
  event_action:=case
    when tg_op='INSERT' then case when next_row.status='pending' then 'requested' else 'assigned' end
    when tg_op='DELETE' and previous.status='pending' then case when actor=subject then 'withdrawn' else 'declined' end
    when tg_op='DELETE' then case when actor=subject then 'left' else 'removed' end
    when previous.status is distinct from next_row.status then
      case when next_row.status='approved' then 'approved' else 'returned_to_pending' end
    else 'roles_changed' end;
  insert into app_private.club_membership_history
    (membership_id,club_id,member_id,actor_id,action,previous_status,next_status,previous_roles,next_roles)
    values(coalesce(next_row.id,previous.id),club,subject,actor,event_action,previous.status,next_row.status,previous.roles,next_row.roles);
  return null;
end $$;
revoke all on function app_private.record_membership_activity() from public,anon,authenticated;
create trigger record_membership_activity after insert or update or delete on public.user_roles
  for each row execute function app_private.record_membership_activity();

create function public.change_club_membership(p_membership uuid,p_revision integer,p_action text,p_roles public.user_role[] default null)
returns void language plpgsql security definer set search_path='' as $$
declare m public.user_roles; caller uuid:=auth.uid(); platform boolean; secretary boolean;
        core_roles public.user_role[]:='{rider,volunteer,spectator}';
        elevated public.user_role[]:='{admin,regional_admin,club_secretary}';
begin
  if caller is null or (app_private.my_band()<>'adult' and not (p_action='leave' and app_private.my_band()='junior')) then
    raise exception 'Membership action unavailable' using errcode='42501';
  end if;
  select * into m from public.user_roles where id=p_membership for update;
  if not found or m.club_id is null then raise exception 'Membership action unavailable' using errcode='42501'; end if;
  platform:=public.is_app_admin();
  secretary:=public.has_club_role(m.club_id,'{club_secretary}');
  if p_action='leave' then
    if m.user_id<>caller or m.roles && (elevated||'manager'::public.user_role) then
      raise exception 'Membership action unavailable' using errcode='42501';
    end if;
  elsif m.user_id=caller or not (platform or secretary or public.has_club_role(m.club_id,'{manager}')
      or public.has_permission('manage_members',m.club_id,null)) or
      (not platform and (m.roles && elevated or ('manager'=any(m.roles) and not secretary))) then
    raise exception 'Membership action unavailable' using errcode='42501';
  end if;
  if m.membership_revision is distinct from p_revision then
    raise exception 'The membership changed. Refresh before trying again.' using errcode='40001';
  end if;
  if p_action='approve' and m.status='pending' and app_private.band(m.user_id)='adult' then
    update public.user_roles set status='approved' where id=m.id;
  elsif p_action='roles' and m.status='approved' and p_roles is not null and cardinality(p_roles)>0
    and not exists(select from unnest(p_roles) r where r is null)
    and (select count(distinct role) from unnest(p_roles) role)=cardinality(p_roles)
    and (platform or p_roles <@ (case when secretary then core_roles||'manager'::public.user_role else core_roles end)) then
    update public.user_roles set roles=p_roles where id=m.id;
  elsif (p_action='decline' and m.status='pending')
     or (p_action='remove' and m.status='approved' and (platform or secretary))
     or (p_action='leave' and m.status in ('pending','approved')) then
    delete from public.user_roles where id=m.id;
    if m.status='approved' then
      -- Keep historic replies and any response justified by another club.
      delete from public.event_availability a using public.club_events e
      where a.event_id=e.id and a.user_id=m.user_id and e.event_timestamp>now()
        and (e.club_id=m.club_id or m.club_id=any(e.participating_club_ids))
        and not exists(select from public.user_roles r where r.user_id=m.user_id and r.status='approved'
          and (r.club_id=e.club_id or r.club_id=any(e.participating_club_ids)));
    end if;
  else
    raise exception 'Membership action unavailable' using errcode='42501';
  end if;
end $$;
revoke all on function public.change_club_membership(uuid,integer,text,public.user_role[]) from public,anon;
grant execute on function public.change_club_membership(uuid,integer,text,public.user_role[]) to authenticated;
revoke execute on function public.remove_club_member(uuid) from authenticated;

create function public.club_membership_activity(p_club uuid,p_before bigint default null)
returns table(id bigint,action text,member_name text,previous_status text,next_status text,
  previous_roles public.user_role[],next_roles public.user_role[],happened_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
  if app_private.my_band()<>'adult' or p_club is null or not (
    public.has_club_role(p_club,'{club_secretary,manager}') or public.has_permission('manage_members',p_club,null)
  ) then raise exception 'Membership history unavailable' using errcode='42501'; end if;
  return query select h.id,h.action,p.full_name,h.previous_status,h.next_status,h.previous_roles,h.next_roles,h.happened_at
  from app_private.club_membership_history h
  left join public.profiles p on p.id=h.member_id and app_private.band(p.id)='adult'
    and app_private.can_see_member(p.id,p_club)
    and exists(select from public.user_roles r where r.user_id=p.id and r.club_id=p_club and r.status in ('pending','approved'))
  where h.club_id=p_club and (p_before is null or h.id<p_before)
  order by h.id desc limit 25;
end $$;
revoke all on function public.club_membership_activity(uuid,bigint) from public,anon;
grant execute on function public.club_membership_activity(uuid,bigint) to authenticated;

create function public.club_membership_queue(p_club uuid,p_status text,p_search text default '',
  p_role public.user_role default null,p_after uuid default null)
returns table(id uuid,user_id uuid,club_id uuid,roles public.user_role[],status text,
  membership_revision integer,full_name text,is_junior boolean)
language plpgsql stable security definer set search_path='' as $$
begin
  if app_private.my_band()<>'adult' or p_club is null or p_status is null or p_status not in ('pending','approved')
    or not (public.has_club_role(p_club,'{club_secretary,manager}') or public.has_permission('manage_members',p_club,null))
  then raise exception 'Membership list unavailable' using errcode='42501'; end if;
  return query select r.id,r.user_id,r.club_id,r.roles,r.status::text,r.membership_revision,p.full_name,
     app_private.band(r.user_id)='junior'
  from public.user_roles r left join public.profiles p on p.id=r.user_id
  where r.club_id=p_club and r.status::text=p_status and app_private.can_see_member(r.user_id,p_club)
    and (p_after is null or r.id>p_after) and (p_role is null or p_role=any(r.roles))
    and (coalesce(btrim(p_search),'')='' or strpos(lower(coalesce(p.full_name,'')),lower(left(btrim(p_search),80)))>0)
  order by r.id limit 25;
end $$;
revoke all on function public.club_membership_queue(uuid,text,text,public.user_role,uuid) from public,anon;
grant execute on function public.club_membership_queue(uuid,text,text,public.user_role,uuid) to authenticated;

-- A grant is immutable after issuance. Revoke it and create a new scoped row
-- when the responsibility changes. The existing active-unique index deduplicates.
create function app_private.guard_delegation_changes() returns trigger
language plpgsql set search_path='' as $$
begin
  if current_user not in ('authenticated','anon') then
    if tg_op='DELETE' then return old; end if;
    return new;
  end if;
  if tg_op='DELETE' then raise exception 'Revoke the grant to retain its history' using errcode='42501'; end if;
  if tg_op='UPDATE' then
    if old.revoked_at is not null or new.revoked_at is null
       or (to_jsonb(new)-'revoked_at') is distinct from (to_jsonb(old)-'revoked_at') then
      raise exception 'Only active grants may be revoked' using errcode='42501';
    end if;
    new.revoked_at:=clock_timestamp();
  elsif new.revoked_at is not null or new.granted_by is distinct from auth.uid() or
    (new.scope_type='club' and not exists(select from public.clubs c where c.id::text=new.scope_value))
    or (new.scope_type='league' and not exists(select from public.leagues l where l.id::text=new.scope_value and l.archived_at is null))
    or (new.scope_type='region' and not exists(select from public.clubs c where c.region=new.scope_value)
        and not exists(select from public.leagues l where l.region=new.scope_value)) then
    raise exception 'Select an active permission scope' using errcode='22023';
  end if;
  return new;
end $$;
revoke all on function app_private.guard_delegation_changes() from public,anon,authenticated;
create trigger guard_delegation_changes before insert or update or delete on public.admin_grants
  for each row execute function app_private.guard_delegation_changes();

create function app_private.guard_training_revision() returns trigger
language plpgsql set search_path='' as $$
declare changed boolean;
begin
  changed:=(new.title,new.event_date,new.event_timestamp,new.event_timezone,new.venue,new.venue_lat,new.venue_lng)
    is distinct from (old.title,old.event_date,old.event_timestamp,old.event_timezone,old.venue,old.venue_lat,old.venue_lng);
  if current_user in ('authenticated','anon') and
    ((new.club_id,new.participating_club_ids,new.competition,new.score_revision)
      is distinct from (old.club_id,old.participating_club_ids,old.competition,old.score_revision)
     or (changed and new.fixture_revision<>old.fixture_revision+1)) then
    raise exception 'Refresh the training session before saving changes' using errcode='40001';
  end if;
  new.fixture_revision:=old.fixture_revision+changed::integer;
  return new;
end $$;
revoke all on function app_private.guard_training_revision() from public,anon,authenticated;
create trigger zz_training_revision before update on public.club_events
  for each row when (old.event_type='training') execute function app_private.guard_training_revision();

-- Keep operational changes in the existing audit stream without storing
-- announcement contents, availability responses or private contact details.
create function app_private.audit_club_administration() returns trigger
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); action text; object_id uuid; details text;
begin
  if actor is null then return null; end if;
  if tg_table_name='admin_grants' then
    if tg_op='UPDATE' and (old.revoked_at is not null or new.revoked_at is null) then return null; end if;
    object_id:=new.id;
    action:=case when tg_op='INSERT' then 'grant_local_admin' else 'revoke_local_admin' end;
    details:=concat_ws(' / ',new.permission,new.scope_type,new.scope_value);
  elsif tg_table_name='club_announcements' then
    if tg_op='INSERT' then action:='create_announcement'; object_id:=new.id; details:=new.club_id::text;
    else action:='delete_announcement'; object_id:=old.id; details:=old.club_id::text; end if;
  else
    if tg_op='UPDATE' and old.fixture_revision=new.fixture_revision then return null; end if;
    object_id:=new.id;
    action:=case when tg_op='INSERT' then 'create_training' else 'edit_training' end;
    details:=new.club_id::text;
  end if;
  insert into public.audit_logs(actor_id,actor_name,action,entity_type,entity_id,details)
  values(actor,'Club administration',action,tg_table_name,object_id::text,details);
  return null;
end $$;
revoke all on function app_private.audit_club_administration() from public,anon,authenticated;
create trigger audit_club_grants after insert or update on public.admin_grants
  for each row execute function app_private.audit_club_administration();
create trigger audit_club_notices after insert or delete on public.club_announcements
  for each row execute function app_private.audit_club_administration();
create trigger audit_club_training after insert or update on public.club_events
  for each row when (new.event_type='training') execute function app_private.audit_club_administration();
