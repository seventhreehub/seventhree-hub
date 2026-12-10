begin;

create function public.is_fixture_timezone(zone text) returns boolean
language sql stable set search_path = '' as $$
  select zone is null or (
    (zone = 'UTC' or zone ~ '^(Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Europe|Indian|Pacific)/[A-Za-z0-9_+-]+(/[A-Za-z0-9_+-]+)?$')
    and exists (select 1 from pg_catalog.pg_timezone_names where name = zone)
  );
$$;

alter table public.clubs add column track_timezone text check (public.is_fixture_timezone(track_timezone));
alter table public.leagues add column fixture_timezone text check (public.is_fixture_timezone(fixture_timezone));
alter table public.club_events
  add column event_timezone text check (public.is_fixture_timezone(event_timezone)),
  add column timezone_review_reason text;

grant update (track_timezone) on public.clubs to authenticated;
grant update (fixture_timezone) on public.leagues to authenticated;

with defaults as (
  select id,case
    when country = 'United Kingdom' then 'Europe/London'
    when country = 'Poland' then 'Europe/Warsaw'
    when country = 'Australia' and (name in ('Le Fevre','Salisbury','Murraylands','Findon') or track_address ~* 'South Australia|, SA( |,|$)') then 'Australia/Adelaide'
    when country = 'Australia' and track_address ~* 'Western Australia|, WA( |,|$)' then 'Australia/Perth'
  end as zone from public.clubs where club_type is distinct from 'national'
)
update public.clubs c set track_timezone=d.zone from defaults d where c.id=d.id and d.zone is not null;

with defaults as (
  select id,case
    when name ~* '(^| )(Poland|Polish|Polska)( |$)' then 'Europe/Warsaw'
    when name ~* '^(South Australia|SA) ' then 'Australia/Adelaide'
    when name ~* '^(Western Australia|WA) ' then 'Australia/Perth'
    when name in ('North & Scotland League','Northern Fours','Northern KO Cup','Midlands League','Midlands Fours',
      'South & Eastern League','South & South Wales League','CS Cup','British Club Championship','British Individual','Welsh Open','Eurovets')
      then 'Europe/London'
  end as zone from public.leagues
)
update public.leagues l set fixture_timezone=d.zone from defaults d where l.id=d.id and d.zone is not null;

-- Verify existing wall-clock labels against their stored instant. Never rewrite either legacy field.
with candidate as (
  select e.id,e.event_timestamp,e.event_date,
    coalesce(c.track_timezone,case
      when e.venue ~* '(^|, )United Kingdom$' or (e.venue = 'Ipswich' and e.competition = 'British Individual')
      then 'Europe/London' end) as zone
  from public.club_events e left join public.clubs c on c.id=e.club_id
), classified as (
  select *, case
    when event_timestamp is null then 'missing_timestamp'
    when zone is null then 'host_timezone_unconfirmed'
    when coalesce(event_date,'') !~ ' [•·] [0-9]{2}:[0-9]{2}$' then 'legacy_time_missing'
    when regexp_replace(replace(coalesce(event_date,''),'·','•'),'(^[A-Za-z]{3} )0([1-9] )','\1\2') <>
      to_char(event_timestamp at time zone zone,'Dy FMDD Mon YYYY "•" HH24:MI') then 'wall_time_disagrees'
  end as reason from candidate
)
update public.club_events e set event_timezone=case when c.reason is null then c.zone end,timezone_review_reason=c.reason
from classified c where c.id=e.id;

create function public.prepare_fixture_time() returns trigger
language plpgsql set search_path = '' as $$
declare expected text;
begin
  if tg_op = 'UPDATE' and
    (new.event_timezone,new.event_timestamp,new.event_date) is not distinct from
    (old.event_timezone,old.event_timestamp,old.event_date) then
    new.timezone_review_reason := old.timezone_review_reason;
    return new;
  end if;
  if new.event_timezone is null then
    if tg_op = 'UPDATE' and old.event_timezone is not null then
      raise exception 'A verified fixture needs its track timezone';
    end if;
    new.timezone_review_reason := 'timezone_unconfirmed';
    return new;
  end if;
  if new.event_timestamp is null or not public.is_fixture_timezone(new.event_timezone) then
    raise exception 'A valid track timezone and start timestamp are required';
  end if;
  expected := to_char(new.event_timestamp at time zone new.event_timezone,'Dy FMDD Mon YYYY "•" HH24:MI');
  if new.event_date is distinct from expected then
    raise exception 'Fixture wall time and timestamp disagree';
  end if;
  new.timezone_review_reason := null;
  return new;
end;
$$;
create trigger z_prepare_fixture_time before insert or update on public.club_events
for each row execute function public.prepare_fixture_time();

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
 if (new.club_id,new.participating_club_ids,new.competition,new.title,new.event_date,new.event_timestamp,new.event_timezone,new.venue,new.venue_lat,new.venue_lng,new.scorekeeper_ids)
    is distinct from (old.club_id,old.participating_club_ids,old.competition,old.title,old.event_date,old.event_timestamp,old.event_timezone,old.venue,old.venue_lat,old.venue_lng,old.scorekeeper_ids)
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

commit;
