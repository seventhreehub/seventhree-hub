-- Requires the controlled-admission candidate. Defaults do not reinterpret saved results.
alter table public.club_events
 add column fixture_revision integer not null default 0,
 add column score_revision integer not null default 0;

create table app_private.match_save_receipts (
 actor uuid not null references auth.users on delete cascade,
 event_id uuid not null references public.club_events on delete cascade,
 request_id uuid not null,
 digest bytea not null,
 score_revision integer not null,
 published boolean not null,
 primary key(actor,event_id,request_id)
);
alter table app_private.match_save_receipts enable row level security;
revoke all on app_private.match_save_receipts from public,anon,authenticated;

-- Preserve final score snapshots independently of the device or editor.
create table app_private.match_result_history (
 event_id uuid not null references public.club_events on delete restrict,
 revision integer not null,
 actor uuid references auth.users on delete set null,
 previous_result jsonb,
 next_result jsonb,
 reason text,
 decided_at timestamptz not null default now(),
 primary key(event_id,revision)
);
alter table app_private.match_result_history enable row level security;
revoke all on app_private.match_result_history from public,anon,authenticated;

create function app_private.guard_match_revisions() returns trigger
language plpgsql set search_path='' as $$
declare changed_score boolean; changed_fixture boolean; client boolean:=current_user in ('anon','authenticated');
begin
 if tg_op='DELETE' then
  if client and old.event_type='match' and (
   coalesce(old.is_live,false) or nullif(btrim(old.result_summary),'') is not null
   or coalesce(old.individual_scores,'[]'::jsonb)<>'[]'::jsonb
   or nullif(btrim(old.match_report),'') is not null
   or cardinality(old.scoresheet_urls)>0
  ) then raise exception 'A fixture with scores, results or attachments cannot be deleted here' using errcode='42501'; end if;
  return old;
 end if;
 if tg_op='INSERT' then
  if client and (new.fixture_revision<>0 or new.score_revision<>0 or (new.event_type='match' and (
   coalesce(new.is_live,false) or new.result_summary is not null or
   coalesce(new.individual_scores,'[]'::jsonb)<>'[]'::jsonb or new.match_report is not null
  ))) then raise exception 'Create the fixture before entering scores' using errcode='42501'; end if;
  return new;
 end if;
 if old.event_type<>'match' then return new; end if;
 changed_score:=(new.is_live,new.score_mode,new.result_summary,new.individual_scores,new.match_report)
    is distinct from (old.is_live,old.score_mode,old.result_summary,old.individual_scores,old.match_report);
 changed_fixture:=(new.club_id,new.participating_club_ids,new.competition,new.title,new.event_date,new.event_timestamp,
    new.event_timezone,new.venue,new.venue_lat,new.venue_lng,new.scorekeeper_ids)
    is distinct from (old.club_id,old.participating_club_ids,old.competition,old.title,old.event_date,old.event_timestamp,
    old.event_timezone,old.venue,old.venue_lat,old.venue_lng,old.scorekeeper_ids);
 if client and (changed_score or new.score_revision<>old.score_revision) then
  raise exception 'Use the checked score editor' using errcode='42501';
 end if;
 if client and changed_fixture and new.fixture_revision<>old.fixture_revision+1 then
  raise exception 'Refresh the fixture before saving changes' using errcode='40001';
 end if;
 -- Trusted structured result writes still advance this revision.
 new.score_revision:=old.score_revision+changed_score::integer;
 new.fixture_revision:=old.fixture_revision+changed_fixture::integer;
 return new;
end $$;
-- Deletion needs to detect publication rows hidden from ordinary users by RLS.
create function app_private.guard_saved_match_delete() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is not null and old.event_type='match' and
  (exists(select from public.match_result_publications where event_id=old.id)
   or exists(select from public.standings_rounds where event_id=old.id and status in ('published','reversed'))) then
  raise exception 'An official or withdrawn result must retain its fixture' using errcode='42501';
 end if;
 return old;
end $$;
revoke all on function app_private.guard_match_revisions(),app_private.guard_saved_match_delete() from public,anon,authenticated;
create trigger zz_match_revisions before insert or update or delete on public.club_events
 for each row execute function app_private.guard_match_revisions();
create trigger match_preserve_published before delete on public.club_events
 for each row execute function app_private.guard_saved_match_delete();

create function public.save_match_score(event uuid,expected_score integer,expected_fixture integer,
 request_id uuid,live boolean,mode text,summary text,riders jsonb,report text,reason_text text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 e public.club_events; receipt app_private.match_save_receipts;
 caller_uid uuid:=auth.uid(); manager boolean; digest bytea; score_changed boolean;
 was_final boolean; has_score boolean; publication boolean; league uuid; selected_year integer;
 meeting public.championship_meetings;
begin
 if app_private.my_band()<>'adult' then raise exception 'Score editing unavailable' using errcode='42501'; end if;
 select * into e from public.club_events where id=event and event_type='match' for update;
 if not found then raise exception 'Score editing unavailable' using errcode='42501'; end if;
 manager:=public.can_edit_fixture_report_links(e.id);
 if not manager and not coalesce(caller_uid=any(e.scorekeeper_ids),false) then
  raise exception 'Score editing unavailable' using errcode='42501';
 end if;
 if request_id is null or live is null or coalesce(mode,'') not in ('team','individual')
  or length(coalesce(summary,''))>500 or length(coalesce(report,''))>12000
  or length(coalesce(reason_text,''))>500 or jsonb_typeof(riders) is distinct from 'array'
  then raise exception 'Invalid score fields' using errcode='22023'; end if;
 summary:=nullif(btrim(summary),'');
 report:=nullif(btrim(report),'');
 reason_text:=nullif(btrim(reason_text),'');
 digest:=sha256(convert_to(jsonb_build_array(expected_score,expected_fixture,live,mode,summary,riders,report,reason_text)::text,'UTF8'));
 select * into receipt from app_private.match_save_receipts r
  where r.actor=caller_uid and r.event_id=e.id and r.request_id=save_match_score.request_id;
 if found then
  if receipt.digest<>digest then raise exception 'Save reference already used' using errcode='22023'; end if;
  return jsonb_build_object('revision',receipt.score_revision,'published',receipt.published,'replayed',true);
 end if;
 if e.score_revision is distinct from expected_score or e.fixture_revision is distinct from expected_fixture then
  raise exception 'Scores or fixture details changed. Load the latest version before saving' using errcode='40001';
 end if;
 score_changed:=(coalesce(e.is_live,false),coalesce(e.score_mode,'team'),e.result_summary,coalesce(e.individual_scores,'[]'::jsonb))
  is distinct from (live,mode,summary,riders);
 was_final:=not coalesce(e.is_live,false) and
  (nullif(btrim(e.result_summary),'') is not null or coalesce(e.individual_scores,'[]'::jsonb)<>'[]'::jsonb);
 has_score:=summary is not null or riders<>'[]'::jsonb;
 if score_changed then
  if jsonb_array_length(riders)>200 or exists(
   select from jsonb_array_elements(riders) s
   where jsonb_typeof(s) is distinct from 'object' or jsonb_typeof(s->'rider') is distinct from 'string'
    or length(btrim(coalesce(s->>'rider',''))) not between 1 and 120
    or jsonb_typeof(s->'points') is distinct from 'number' or coalesce(s->>'points','') !~ '^-?[0-9]{1,15}$'
  ) or exists(select from jsonb_array_elements(riders) s group by lower(btrim(s->>'rider')) having count(*)>1)
  then raise exception 'Enter each rider once with valid whole-number points' using errcode='22023'; end if;

  if was_final then
   if not manager then raise exception 'Only a fixture manager may correct or reopen a final result' using errcode='42501'; end if;
   if length(coalesce(reason_text,''))<5 or (not live and not has_score) then
    raise exception 'Give a reason and reopen the match before clearing a final score' using errcode='22023';
   end if;
  end if;
  select * into meeting from public.championship_meetings where event_id=e.id;
  if found and (meeting.status<>'scheduled' or (not live and has_score) or
    exists(select from public.championship_result_revisions where meeting_id=meeting.id)) then
   raise exception 'Use the official championship workflow for this result' using errcode='42501';
  end if;
  if exists(select from public.standings_rounds where event_id=e.id and status in ('published','reversed')) then
   raise exception 'Use the automatic standings result editor' using errcode='42501';
  end if;
  select id into league from public.leagues where name=e.competition;
  selected_year:=extract(year from e.event_timestamp at time zone 'Europe/London');
  if league is not null and selected_year is not null then
   perform standings_private.lock_season(league,selected_year);
   if not live and has_score and exists(select from public.standings_seasons s
    where s.league_id=league and s.season_year=selected_year and s.automatic) then
    raise exception 'Publish the result through automatic standings' using errcode='42501';
   end if;
  end if;
 end if;

 publication:=score_changed and not live and has_score and not was_final;
 if score_changed or e.match_report is distinct from report then
  if score_changed then
   update public.club_events c set is_live=live,score_mode=mode,result_summary=summary,
    individual_scores=riders,match_report=report where c.id=e.id returning c.score_revision into e.score_revision;
  else
   update public.club_events c set match_report=report where c.id=e.id returning c.score_revision into e.score_revision;
  end if;
  if score_changed and (was_final or publication) then
   insert into app_private.match_result_history(event_id,revision,actor,previous_result,next_result,reason)
   values(e.id,e.score_revision,caller_uid,
    case when was_final then jsonb_build_object('mode',e.score_mode,'summary',e.result_summary,'riders',e.individual_scores) end,
    case when not live and has_score then jsonb_build_object('mode',mode,'summary',summary,'riders',riders) end,
    reason_text);
  end if;
  insert into public.audit_logs(actor_id,actor_name,action,entity_type,entity_id,details)
  values(caller_uid,coalesce((select full_name from public.profiles where id=caller_uid),'Member'),
   case when not score_changed then 'update_match_report' when was_final and live then 'reopen_match'
    when was_final then 'correct_match_result' when publication then 'publish_match_result' else 'live_score_update' end,
   'club_event',e.id::text,coalesce(reason_text,'Checked match save'));
 end if;
 insert into app_private.match_save_receipts values(caller_uid,e.id,request_id,digest,e.score_revision,publication);
 return jsonb_build_object('revision',e.score_revision,'published',publication,'replayed',false);
end $$;
revoke all on function public.save_match_score(uuid,integer,integer,uuid,boolean,text,text,jsonb,text,text) from public,anon;
grant execute on function public.save_match_score(uuid,integer,integer,uuid,boolean,text,text,jsonb,text,text) to authenticated;
