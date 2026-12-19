-- Opt-in for new seasons. Nothing in this migration backfills legacy results or standings.
create schema if not exists standings_private;
revoke all on schema standings_private from public, anon, authenticated;

create table public.standings_seasons (
  id uuid primary key default gen_random_uuid(),
  league_id uuid not null references public.leagues(id) on delete restrict,
  season_year integer not null check (season_year between 2027 and 9999),
  format text not null check (format in ('north_scotland', 'northern_fours')),
  automatic boolean not null default false,
  group_a_size integer,
  division_one_size integer,
  unique (league_id, season_year),
  check ((format = 'north_scotland' and group_a_size >= 1 and division_one_size >= 1)
    or (format = 'northern_fours' and group_a_size is null and division_one_size is null))
);

create table public.standings_teams (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.standings_seasons(id) on delete restrict,
  name text not null check (char_length(name) between 1 and 80),
  club_id uuid references public.clubs(id) on delete restrict,
  unique (season_id, id)
);
create unique index standings_teams_season_name on public.standings_teams(season_id, lower(name));

create table public.standings_rounds (
  event_id uuid primary key references public.club_events(id) on delete restrict,
  season_id uuid not null references public.standings_seasons(id) on delete restrict,
  round_number integer not null check (round_number between 1 and 100),
  section text not null check (section in ('group_a','group_b','division_one','division_two','fours')),
  team_ids uuid[] not null,
  status text not null default 'unpublished' check (status in ('unpublished','published','reversed')),
  revision integer not null default 0,
  result jsonb not null default '[]'::jsonb,
  unique (season_id, round_number, section)
);

create table public.standings_adjustments (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null,
  team_id uuid not null,
  points numeric not null check (points <> 0 and abs(points) <= 10000 and scale(points) <= 3),
  reason text not null check (char_length(reason) between 3 and 500),
  foreign key (season_id,team_id) references public.standings_teams(season_id,id)
);
create index standings_adjustments_season_team on public.standings_adjustments(season_id,team_id);

create table public.standings_history (
  id bigint generated always as identity primary key,
  season_id uuid not null references public.standings_seasons(id),
  event_id uuid references public.standings_rounds(event_id),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  details jsonb not null,
  recorded_at timestamptz not null default now()
);
create index standings_history_season_time on public.standings_history(season_id, recorded_at desc);

alter table public.standings_seasons enable row level security;
alter table public.standings_teams enable row level security;
alter table public.standings_rounds enable row level security;
alter table public.standings_adjustments enable row level security;
alter table public.standings_history enable row level security;
revoke all on public.standings_seasons, public.standings_teams, public.standings_rounds,
  public.standings_adjustments, public.standings_history from public, anon, authenticated;

grant select on public.standings_seasons, public.standings_teams, public.standings_rounds to anon, authenticated;
grant select(season_id,team_id,points) on public.standings_adjustments to anon, authenticated;
grant select on public.standings_history to authenticated;
create policy "Read standings seasons" on public.standings_seasons for select to anon,authenticated using (true);
create policy "Read season teams" on public.standings_teams for select to anon,authenticated using (true);
create policy "Read match standings results" on public.standings_rounds for select to anon,authenticated using (true);
create policy "Read adjustment totals" on public.standings_adjustments for select to anon,authenticated using (true);
create policy "Standings administrators read history" on public.standings_history for select to authenticated
  using (exists (select 1 from public.standings_seasons s join public.leagues l on l.id=s.league_id
    where s.id=standings_history.season_id and public.has_permission('manage_standings',null,l.name)));

create view public.automatic_league_standings with (security_invoker = true) as
with contributions as (
  select r.season_id, x.team_id, count(*) filter(where x.status='raced')::integer as played,
         sum(x.race_points) as race_points, sum(x.league_points) as points
  from public.standings_rounds r
  cross join lateral jsonb_to_recordset(r.result) x(team_id uuid,status text,race_points numeric,league_points numeric)
  where r.status='published'
  group by r.season_id,x.team_id
), adjustments as (
  select season_id,team_id,sum(points) as points from public.standings_adjustments group by season_id,team_id
), totals as (
  select t.id,t.season_id,s.league_id,s.season_year,t.name as team_name,t.club_id,
    s.format,coalesce(c.played,0) as played,coalesce(c.race_points,0) as race_points,
    coalesce(c.points,0) as calculated_points,coalesce(a.points,0) as adjustment_points,
    coalesce(c.points,0)+coalesce(a.points,0) as league_points
  from public.standings_teams t join public.standings_seasons s on s.id=t.season_id
  left join contributions c on c.season_id=t.season_id and c.team_id=t.id
  left join adjustments a on a.season_id=t.season_id and a.team_id=t.id
  where s.automatic
)
select totals.*,rank() over (partition by season_id order by league_points desc,
  case when format='northern_fours' then race_points end desc nulls last) as position
from totals;
revoke all on public.automatic_league_standings from public,anon,authenticated;
grant select on public.automatic_league_standings to anon,authenticated;

create function standings_private.require_admin(p_league uuid) returns text
language plpgsql stable set search_path='' as $$
declare l_name text;
begin
  select name into l_name from public.leagues where id=p_league;
  if auth.uid() is null or l_name is null or not public.has_permission('manage_standings',null,l_name) then
    raise exception 'Standings administrator permission is required' using errcode='42501';
  end if;
  return l_name;
end;
$$;

create function standings_private.lock_season(p_league uuid,p_year integer) returns void
language sql set search_path='' as $$
  select pg_advisory_xact_lock(hashtextextended(p_league::text || ':' || p_year::text,0));
$$;

create function standings_private.record_change(p_season uuid,p_event uuid,p_action text,p_details jsonb) returns void
language sql set search_path='' as $$
  insert into public.standings_history(season_id,event_id,actor_id,action,details)
  values(p_season,p_event,auth.uid(),p_action,p_details);
$$;

create function public.save_standings_season(
  p_league uuid,p_year integer,p_automatic boolean,p_group_a integer,p_division_one integer,p_teams jsonb
) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  l_name text := standings_private.require_admin(p_league);
  format_key text;
  season_row public.standings_seasons;
  team_count integer;
begin
  format_key := case l_name when 'North & Scotland League' then 'north_scotland'
    when 'Northern Fours' then 'northern_fours' end;
  if format_key is null then raise exception 'This competition is managed manually'; end if;
  if p_year is null or p_year < 2027 then raise exception '2026 and earlier standings are protected and remain manual'; end if;
  if p_automatic is null or jsonb_typeof(p_teams) is distinct from 'array' then raise exception 'Choose a standings mode and enter the registered teams'; end if;
  team_count := jsonb_array_length(p_teams);
  if p_automatic and (team_count not between 2 and 30) then raise exception 'Enter between 2 and 30 registered teams'; end if;
  if team_count > 30 or exists (
    select 1 from jsonb_to_recordset(p_teams) t(id uuid,name text,club_id uuid)
    where t.name is null or char_length(btrim(t.name)) not between 1 and 80
  ) then raise exception 'Enter a name for each registered team'; end if;
  if format_key='north_scotland' and (p_group_a is null or p_division_one is null
    or p_group_a < 1 or p_division_one < 1
    or (p_automatic and (p_group_a >= team_count or p_division_one >= team_count))) then
    raise exception 'Set valid sizes for Group A and Division 1';
  end if;
  perform standings_private.lock_season(p_league,p_year);
  select * into season_row from public.standings_seasons where league_id=p_league and season_year=p_year for update;
  if found and (exists(select 1 from public.standings_rounds where season_id=season_row.id)
    or exists(select 1 from public.standings_adjustments where season_id=season_row.id)) then
    raise exception 'Mode, scoring and team registration are locked once a fixture or adjustment is recorded';
  end if;
  if p_automatic and (
    exists(select 1 from public.league_standings where league_name=l_name and season_year=p_year)
    or exists(select 1 from public.club_events e where e.competition=l_name and e.event_type='match'
      and extract(year from e.event_timestamp at time zone 'Europe/London')=p_year and not coalesce(e.is_live,false)
      and (nullif(btrim(e.result_summary),'') is not null or coalesce(e.individual_scores,'[]'::jsonb)<>'[]'::jsonb))
  ) then raise exception 'Existing manual standings or official results must be reconciled before enabling automatic mode'; end if;
  insert into public.standings_seasons(league_id,season_year,format,automatic,group_a_size,division_one_size)
  values(p_league,p_year,format_key,p_automatic,
    case when format_key='north_scotland' then p_group_a end,
    case when format_key='north_scotland' then p_division_one end)
  on conflict(league_id,season_year) do update set automatic=excluded.automatic,
    group_a_size=excluded.group_a_size,division_one_size=excluded.division_one_size
  returning * into season_row;

  delete from public.standings_teams where season_id=season_row.id;
  insert into public.standings_teams(id,season_id,name,club_id)
  select coalesce(t.id,gen_random_uuid()),season_row.id,btrim(t.name),t.club_id
  from jsonb_to_recordset(p_teams) t(id uuid,name text,club_id uuid);
  perform standings_private.record_change(season_row.id,null,'configure',jsonb_build_object(
    'automatic',p_automatic,'format',format_key,'group_a_size',season_row.group_a_size,
    'division_one_size',season_row.division_one_size,'teams',p_teams));
  return season_row.id;
end;
$$;

create function public.configure_standings_fixture(p_event uuid,p_round integer,p_section text,p_team_ids uuid[])
returns void language plpgsql security definer set search_path='' as $$
declare
  e public.club_events;
  s public.standings_seasons;
  old_round public.standings_rounds;
  entry_count integer;
  expected_count integer;
  fixture_year integer;
  league uuid;
begin
  select f.* into strict e from public.club_events f where f.id=p_event for update;
  select id into league from public.leagues where name=e.competition;
  perform standings_private.require_admin(league);
  fixture_year := extract(year from e.event_timestamp at time zone 'Europe/London');
  perform standings_private.lock_season(league,fixture_year);
  select * into s from public.standings_seasons ss where ss.league_id=league and ss.season_year=fixture_year and ss.automatic for update;
  if not found or e.event_type<>'match' then raise exception 'Enable automatic standings for this fixture’s league and season first'; end if;
  select * into old_round from public.standings_rounds where event_id=p_event for update;
  if (old_round.status <> 'unpublished') or (not coalesce(e.is_live,false) and
     (nullif(btrim(e.result_summary),'') is not null or coalesce(e.individual_scores,'[]'::jsonb)<>'[]'::jsonb)) then
    raise exception 'Published results cannot be reassigned';
  end if;
  select count(*) into entry_count from public.standings_teams where season_id=s.id;
  expected_count := case
    when s.format='northern_fours' and p_section='fours' then entry_count
    when s.format='north_scotland' and p_round=1 and p_section='group_a' then s.group_a_size
    when s.format='north_scotland' and p_round=1 and p_section='group_b' then entry_count-s.group_a_size
    when s.format='north_scotland' and p_round>1 and p_section='division_one' then s.division_one_size
    when s.format='north_scotland' and p_round>1 and p_section='division_two' then entry_count-s.division_one_size
  end;
  if p_round is null or p_round not between 1 and 100 or expected_count is null then raise exception 'Choose a valid round and section'; end if;
  if cardinality(p_team_ids) is distinct from expected_count or
    (select count(*) from public.standings_teams where season_id=s.id and id=any(p_team_ids))<>expected_count then
    raise exception 'Choose % distinct registered teams, including any absentees',expected_count;
  end if;
  if exists(select 1 from public.standings_rounds r where r.season_id=s.id and r.round_number=p_round
    and r.event_id<>p_event and r.team_ids && p_team_ids) then
    raise exception 'A team is already assigned to another section in this round';
  end if;
  insert into public.standings_rounds(event_id,season_id,round_number,section,team_ids)
  values(p_event,s.id,p_round,p_section,p_team_ids)
  on conflict(event_id) do update set round_number=excluded.round_number, section=excluded.section, team_ids=excluded.team_ids, revision=public.standings_rounds.revision+1;
  perform standings_private.record_change(s.id,p_event,'assign_fixture',jsonb_build_object(
    'round',p_round,'section',p_section,'teams',p_team_ids));
end;
$$;

create function standings_private.require_scorekeeper(e public.club_events) returns void
language plpgsql stable set search_path='' as $$
begin
  if auth.uid() is null or not (
    public.has_permission('manage_fixtures',e.club_id,e.competition)
    or public.has_club_role(e.club_id,array['club_secretary','manager']::public.user_role[])
    or coalesce(auth.uid()=any(e.scorekeeper_ids),false)
  ) then raise exception 'Scorekeeper permission is required for this fixture' using errcode='42501'; end if;
end;
$$;

create function standings_private.calculate_result(r public.standings_rounds,p_results jsonb) returns jsonb
language plpgsql stable set search_path='' as $$
declare
  s public.standings_seasons;
  top_points integer;
  average_pairs boolean;
  calculated jsonb;
begin
  if jsonb_typeof(p_results) is distinct from 'array' then raise exception 'Enter a result for every registered fixture team'; end if;
  if jsonb_array_length(p_results) <> cardinality(r.team_ids) or
    (select count(distinct x.team_id) from jsonb_to_recordset(p_results) x(team_id uuid) where x.team_id=any(r.team_ids)) <> cardinality(r.team_ids)
  then raise exception 'Enter a result for every registered fixture team exactly once'; end if;
  if exists (
    select 1 from jsonb_to_recordset(p_results) x(status text,race_points numeric,finish_order integer)
    where x.status is null or x.status not in ('raced','withdrawn','absent')
      or (x.status='raced' and (x.race_points is null or not (x.race_points between 0 and 10000) or scale(x.race_points)>3))
      or (x.status<>'raced' and (x.race_points is not null or x.finish_order is not null))
      or (x.finish_order is not null and x.finish_order not between 1 and cardinality(r.team_ids))
  ) then raise exception 'Enter valid race points and statuses'; end if;
  if not exists(select 1 from jsonb_to_recordset(p_results) x(status text) where x.status='raced') then
    raise exception 'Use Reverse or cancel when nobody raced';
  end if;
  select * into strict s from public.standings_seasons where id=r.season_id;
  select count(*) into top_points from public.standings_teams where season_id=s.id;
  if r.section in ('group_a','group_b') then top_points := greatest(s.group_a_size,top_points-s.group_a_size); end if;
  if r.section='division_two' then top_points := top_points-s.division_one_size; end if;
  average_pairs := r.section in ('division_one','division_two');
  if exists (
    select 1 from jsonb_to_recordset(p_results) x(status text,race_points numeric,finish_order integer)
    where x.status='raced' group by x.race_points
    having (average_pairs and (count(*)>2 or count(x.finish_order)>0))
      or (not average_pairs and count(*)>1 and count(distinct x.finish_order)<>count(*))
  ) then
    if average_pairs then raise exception 'The source confirms two-team ties only. Ask the league recorder to confirm a larger tie'; end if;
    raise exception 'For tied race points, enter each tied team’s official finishing order';
  end if;
  with input as (
    select * from jsonb_to_recordset(p_results) x(team_id uuid,status text,race_points numeric,finish_order integer)
  ), ranked as (
    select team_id,
      rank() over (order by race_points desc,case when not average_pairs then finish_order end)::integer as position,
      count(*) over (partition by race_points) as tied
    from input where status='raced'
  )
  select jsonb_agg(jsonb_build_object('team_id',i.team_id,'team_name',t.name,'status',i.status,
    'race_points',i.race_points,'finish_order',i.finish_order,'position',p.position,
    'league_points',case when p.position is null then 0
      else top_points-p.position+1 - case when average_pairs and p.tied=2 then 0.5 else 0 end end)
    order by p.position nulls last,t.name,i.team_id)
  into calculated
  from input i join public.standings_teams t on t.id=i.team_id
  left join ranked p on p.team_id=i.team_id;
  if not average_pairs and exists (
    select 1 from jsonb_to_recordset(calculated) x(position integer,finish_order integer,race_points numeric)
    where x.finish_order is not null and x.finish_order<>x.position
      and (select count(*) from jsonb_to_recordset(calculated) other(race_points numeric)
        where other.race_points=x.race_points)>1
  ) then raise exception 'Official finishing places must match the positions occupied by the tied teams'; end if;
  return calculated;
end;
$$;

create function public.preview_standings_result(p_event uuid,p_results jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare e public.club_events; r public.standings_rounds;
begin
  select * into strict e from public.club_events where id=p_event;
  perform standings_private.require_scorekeeper(e);
  select * into strict r from public.standings_rounds where event_id=p_event;
  return standings_private.calculate_result(r,p_results);
end;
$$;

create function public.publish_standings_result(p_event uuid,p_revision integer,p_results jsonb,p_reverse_reason text)
returns integer language plpgsql security definer set search_path='' as $$
declare
  e public.club_events;
  r public.standings_rounds;
  s public.standings_seasons;
  new_result jsonb;
  new_status text;
  summary text;
begin
  select * into strict e from public.club_events where id=p_event for update;
  perform standings_private.require_scorekeeper(e);
  select * into strict r from public.standings_rounds where event_id=p_event;
  select * into strict s from public.standings_seasons where id=r.season_id;
  perform standings_private.lock_season(s.league_id,s.season_year);
  if p_reverse_reason is null then
    new_result:=standings_private.calculate_result(r,p_results);
    new_status:='published';
    select string_agg((x.value->>'team_name') || ' ' || (x.value->>'race_points'), ' · ' order by x.ordinality)
    into summary from jsonb_array_elements(new_result) with ordinality x where x.value->>'status'='raced';
    if (r.status,r.result) is not distinct from (new_status,new_result) then return r.revision; end if;
  else
    p_reverse_reason:=btrim(p_reverse_reason);
    if char_length(p_reverse_reason) not between 3 and 500 then raise exception 'Enter a reversal reason (3 to 500 characters)'; end if;
    new_result:='[]'::jsonb;
    new_status:='reversed';
    if r.status='reversed' then return r.revision; end if;
  end if;
  if p_revision is distinct from r.revision then raise exception 'This result changed. Refresh the fixture before trying again'; end if;

  update public.standings_rounds set result=new_result,status=new_status,revision=revision+1 where event_id=p_event;
  update public.club_events set result_summary=summary,is_live=false,score_mode='team',individual_scores='[]'::jsonb where id=p_event;
  perform standings_private.record_change(s.id,p_event,
    case when new_status='reversed' then 'reverse' when r.status='published' then 'amend' else 'publish' end,
    jsonb_build_object('previous',r.result,'result',new_result,'revision',r.revision+1,'reason',p_reverse_reason));
  return r.revision+1;
end;
$$;

create function public.adjust_automatic_standings(p_season uuid,p_team uuid,p_points numeric,p_reason text,p_request uuid)
returns void language plpgsql security definer set search_path='' as $$
declare s public.standings_seasons; adjustment public.standings_adjustments;
begin
  select * into strict s from public.standings_seasons where id=p_season and automatic;
  perform standings_private.require_admin(s.league_id);
  perform standings_private.lock_season(s.league_id,s.season_year);
  if not exists(select 1 from public.standings_seasons where id=p_season and automatic) then
    raise exception 'The season is no longer automatic';
  end if;
  insert into public.standings_adjustments(id,season_id,team_id,points,reason)
  values(p_request,p_season,p_team,p_points,btrim(p_reason)) on conflict(id) do nothing
  returning * into adjustment;
  if found then
    perform standings_private.record_change(s.id,null,'adjust',jsonb_build_object(
      'adjustment_id',adjustment.id,'team_id',adjustment.team_id,'points',adjustment.points,'reason',adjustment.reason));
  elsif not exists(select 1 from public.standings_adjustments where id=p_request and season_id=p_season
    and team_id=p_team and points=p_points and reason=btrim(p_reason)) then
    raise exception 'This adjustment request was already used';
  end if;
end;
$$;

-- Official results for an automatic season must go through the publication RPC.
-- Existing manual fixtures, scoresheet/report edits, and live scoring still use their original path.
create function standings_private.guard_fixture() returns trigger
language plpgsql set search_path='' as $$
declare
  r public.standings_rounds;
  league uuid;
  yr integer;
  protected boolean;
  new_final boolean;
begin
  if current_user not in ('anon','authenticated') or new.event_type<>'match' then return new; end if;
  if tg_op='UPDATE' then
    select * into r from public.standings_rounds where event_id=old.id;
    if found and (new.competition,extract(year from new.event_timestamp at time zone 'Europe/London'))
      is distinct from (old.competition,extract(year from old.event_timestamp at time zone 'Europe/London')) then
      raise exception 'A linked fixture cannot move to another season or league';
    end if;
    if (new.result_summary,new.is_live,new.individual_scores,new.score_mode)
      is not distinct from (old.result_summary,old.is_live,old.individual_scores,old.score_mode) then return new; end if;
    if r.status in ('published','reversed') then raise exception 'Use the official team result editor to change a published or reversed result'; end if;
  end if;
  new_final := not coalesce(new.is_live,false) and
    (nullif(btrim(new.result_summary),'') is not null or coalesce(new.individual_scores,'[]'::jsonb)<>'[]'::jsonb);
  if new_final then
    select id into league from public.leagues where name=new.competition;
    yr:=extract(year from new.event_timestamp at time zone 'Europe/London');
    if league is not null and yr is not null then
      perform pg_advisory_xact_lock(hashtextextended(league::text || ':' || yr::text,0));
      select ss.automatic into protected from public.standings_seasons ss where ss.league_id=league and ss.season_year=yr;
      if protected then raise exception 'Publish an official team result from the automatic standings editor'; end if;
    end if;
  end if;
  return new;
end;
$$;
create trigger protect_automatic_fixture before insert or update on public.club_events
for each row execute function standings_private.guard_fixture();

create function standings_private.guard_manual_standings() returns trigger
language plpgsql set search_path='' as $$
declare league uuid; yr integer; l_name text; i integer;
begin
  for i in 1..2 loop
    if i=1 and tg_op<>'INSERT' then l_name:=old.league_name; yr:=old.season_year;
    elsif i=2 and tg_op<>'DELETE' then l_name:=new.league_name; yr:=new.season_year;
    else continue;
    end if;
    select id into league from public.leagues where name=l_name;
    if league is not null and yr>=2027 then
      perform pg_advisory_xact_lock(hashtextextended(league::text || ':' || yr::text,0));
      if exists(select 1 from public.standings_seasons where league_id=league and season_year=yr and automatic) then
        raise exception 'Use recorded adjustments for this automatic season';
      end if;
    end if;
  end loop;
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;
create trigger protect_manual_standings before insert or update or delete on public.league_standings
for each row execute function standings_private.guard_manual_standings();

revoke execute on all functions in schema standings_private from public,anon,authenticated;
revoke execute on function public.save_standings_season(uuid,integer,boolean,integer,integer,jsonb),
  public.configure_standings_fixture(uuid,integer,text,uuid[]), public.preview_standings_result(uuid,jsonb),
  public.publish_standings_result(uuid,integer,jsonb,text),
  public.adjust_automatic_standings(uuid,uuid,numeric,text,uuid) from public,anon,authenticated;
grant execute on function public.save_standings_season(uuid,integer,boolean,integer,integer,jsonb),
  public.configure_standings_fixture(uuid,integer,text,uuid[]), public.preview_standings_result(uuid,jsonb),
  public.publish_standings_result(uuid,integer,jsonb,text),
  public.adjust_automatic_standings(uuid,uuid,numeric,text,uuid) to authenticated;
