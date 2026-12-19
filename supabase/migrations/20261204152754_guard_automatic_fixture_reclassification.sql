-- Changing fixture metadata alone must not turn a legacy final into an
-- automatic season result that has no recorded contributions.
create function standings_private.guard_legacy_final_reclassification() returns trigger
language plpgsql set search_path='' as $$
declare target_league uuid; target_year integer;
begin
  if current_user not in ('anon','authenticated') or old.event_type<>'match'
    or old.is_live or (nullif(btrim(old.result_summary),'') is null and old.individual_scores='[]'::jsonb)
    or (new.competition,extract(year from new.event_timestamp at time zone 'Europe/London'))
      is not distinct from (old.competition,extract(year from old.event_timestamp at time zone 'Europe/London'))
  then return new; end if;
  select id into target_league from public.leagues where name=new.competition;
  target_year:=extract(year from new.event_timestamp at time zone 'Europe/London');
  if target_league is not null and target_year is not null then
    perform pg_advisory_xact_lock(hashtextextended(target_league::text || ':' || target_year::text,0));
    if exists(select 1 from public.standings_seasons where league_id=target_league and season_year=target_year and automatic)
    then raise exception 'Reconcile this completed match before moving it into an automatic season'; end if;
  end if;
  return new;
end;
$$;
revoke execute on function standings_private.guard_legacy_final_reclassification() from public,anon,authenticated;
create trigger protect_automatic_reclassification before update of competition,event_timestamp on public.club_events
for each row execute function standings_private.guard_legacy_final_reclassification();
