-- Requires fixture_timezones and regulations_library.
alter table public.admin_grants drop constraint admin_grants_permission_check;
alter table public.admin_grants add constraint admin_grants_permission_check check (
  permission in ('manage_fixtures','manage_standings','post_news','moderate_content','manage_members',
    'manage_clubs','send_notifications','manage_featured_content','manage_regulations',
    'manage_championships','manage_championship_entries','publish_championship_results','confirm_championship_progression')
  and (permission not in ('manage_featured_content','manage_regulations') or scope_type='global')
  and (scope_type not in ('country','country_region','championship') or permission in
    ('manage_championships','manage_championship_entries','publish_championship_results','confirm_championship_progression'))
);
alter table public.admin_grants drop constraint admin_grants_scope_type_check;
alter table public.admin_grants add constraint admin_grants_scope_type_check check (
  scope_type in ('global','region','league','club','country','country_region','championship')
  and (scope_type<>'country' or scope_value ~ '^[A-Z]{2}$')
  and (scope_type<>'country_region' or scope_value ~ '^[A-Z]{2}:[^:]+$')
  and (scope_type<>'championship' or scope_value ~ '^[0-9a-f-]{36}$')
);

create table public.championship_series (
  id uuid primary key default gen_random_uuid(),
  name text not null check(length(btrim(name)) between 1 and 160),
  organiser text not null check(length(btrim(organiser)) between 1 and 160),
  country_code text check(country_code ~ '^[A-Z]{2}$'),
  unique(name,organiser,country_code)
);
create table public.championship_editions (
  id uuid primary key default gen_random_uuid(),
  series_id uuid references public.championship_series(id) on delete restrict,
  name text not null check(length(btrim(name)) between 1 and 160),
  season text not null check(length(btrim(season)) between 1 and 30),
  organiser text not null check(length(btrim(organiser)) between 1 and 160),
  country_code text check(country_code ~ '^[A-Z]{2}$'),
  region text check(length(region)<=100 and position(':' in region)=0),
  league_id uuid references public.leagues(id) on delete restrict,
  host_club_id uuid references public.clubs(id) on delete restrict,
  starts_on date not null,
  ends_on date not null check(ends_on>=starts_on),
  entry_deadline timestamptz,
  entry_url text check(public.is_public_source_url(entry_url)),
  description text check(length(description)<=1200),
  status text not null default 'draft' check(status in ('draft','published','completed','cancelled')),
  revision integer not null default 1 check(revision>0),
  check (region is null or country_code is not null)
);
create index championship_editions_schedule_idx on public.championship_editions(status,starts_on);

create function competition_private.has_championship_scope(
  p_permission text,p_edition uuid,p_country text,p_region text,p_league uuid,p_club uuid
) returns boolean language sql stable security definer set search_path='' as $$
  select (select auth.uid()) is not null and (
    public.is_app_admin() or exists(select from public.admin_grants g
      where g.user_id=(select auth.uid()) and g.revoked_at is null and g.permission=p_permission
      and (g.scope_type='global'
        or (g.scope_type='country' and g.scope_value=p_country)
        or (g.scope_type='country_region' and g.scope_value=p_country||':'||p_region)
        or (g.scope_type='championship' and g.scope_value=p_edition::text)
        or (g.scope_type='league' and g.scope_value=p_league::text)
        or (g.scope_type='club' and g.scope_value=p_club::text)
      )
    )
  );
$$;
create function competition_private.can_manage_championship(p_edition uuid,p_permission text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select from public.championship_editions c where c.id=p_edition and
    competition_private.has_championship_scope(p_permission,c.id,c.country_code,c.region,c.league_id,c.host_club_id));
$$;
create function competition_private.can_read_championship(p_edition uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select from public.championship_editions c where c.id=p_edition and (
    c.status<>'draft' or exists (select from (values ('manage_championships'),('manage_championship_entries'),
      ('publish_championship_results'),('confirm_championship_progression')) p(permission)
      where competition_private.has_championship_scope(p.permission,c.id,c.country_code,c.region,c.league_id,c.host_club_id))));
$$;
revoke execute on function competition_private.has_championship_scope(text,uuid,text,text,uuid,uuid),
  competition_private.can_manage_championship(uuid,text),competition_private.can_read_championship(uuid) from public;
grant usage on schema competition_private to anon;
grant execute on function competition_private.can_read_championship(uuid) to anon,authenticated;
grant execute on function competition_private.has_championship_scope(text,uuid,text,text,uuid,uuid),
  competition_private.can_manage_championship(uuid,text) to authenticated;

create function public.championship_permissions(p_edition uuid) returns text[]
language sql stable security invoker set search_path='' as $$
  select coalesce(array_agg(p.permission),'{}'::text[]) from (values('manage_championships'),
    ('manage_championship_entries'),('publish_championship_results'),('confirm_championship_progression')) p(permission)
  where competition_private.can_manage_championship(p_edition,p.permission);
$$;
revoke execute on function public.championship_permissions(uuid) from public,anon;
grant execute on function public.championship_permissions(uuid) to authenticated;

create table public.championship_categories (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.championship_editions(id) on delete restrict,
  title text not null check(length(btrim(title)) between 1 and 100),
  format text not null check(format in ('individual','pairs','team')),
  protected_entries boolean not null default true,
  unique(edition_id,title),
  unique(edition_id,id)
);
create table public.championship_stages (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null,
  category_id uuid not null,
  title text not null check(length(btrim(title)) between 1 and 120),
  kind text not null check (kind in ('qualifier','preliminary','quarter_final','semi_final','final','consolation','run_off','custom')),
  stage_no integer not null check(stage_no between 1 and 200),
  scoring_mode text not null default 'manual' check (scoring_mode in ('manual','fixture_team','fixture_individual')),
  foreign key(edition_id,category_id) references public.championship_categories(edition_id,id) on delete restrict,
  unique(category_id,stage_no),
  unique(edition_id,category_id,id)
);
create index championship_stages_edition_idx on public.championship_stages(edition_id);
create table public.championship_meetings (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null,
  category_id uuid not null,
  stage_id uuid not null,
  event_id uuid not null unique references public.club_events(id) on delete restrict,
  group_name text check(length(group_name)<=80),
  status text not null default 'scheduled' check(status in ('scheduled','postponed','cancelled')),
  foreign key(edition_id,category_id,stage_id) references public.championship_stages(edition_id,category_id,id) on delete restrict,
  unique(edition_id,category_id,id)
);
create index championship_meetings_edition_idx on public.championship_meetings(edition_id,stage_id);

create table public.competition_teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check(length(btrim(name)) between 1 and 120),
  kind text not null check(kind in ('club','regional','national','combined','temporary')),
  parent_club_id uuid references public.clubs(id) on delete restrict,
  country_code text check(country_code ~ '^[A-Z]{2}$'),
  region text check(length(region)<=100),
  edition_id uuid references public.championship_editions(id) on delete restrict,
  check(kind<>'club' or parent_club_id is not null),
  check(kind<>'temporary' or edition_id is not null),
  unique nulls not distinct(name,kind,parent_club_id,country_code,region,edition_id)
);
create index competition_teams_edition_idx on public.competition_teams(edition_id) where edition_id is not null;
create index competition_teams_parent_idx on public.competition_teams(parent_club_id) where parent_club_id is not null;

create table public.championship_entries (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null,
  category_id uuid not null,
  entry_code text not null check(entry_code ~ '^[A-Za-z0-9-]{1,24}$'),
  display_name text check(length(btrim(display_name)) between 1 and 120),
  team_id uuid references public.competition_teams(id) on delete restrict,
  club_id uuid references public.clubs(id) on delete restrict,
  status text not null default 'entered' check(status in ('entered','seeded','reserve','withdrawn','replaced')),
  foreign key(edition_id,category_id) references public.championship_categories(edition_id,id) on delete restrict,
  unique(category_id,entry_code),
  unique(edition_id,category_id,id)
);
create index championship_entries_edition_idx on public.championship_entries(edition_id,category_id);

-- Public entries carry a safe sporting label. Private organiser records carry the roster and optional account link.
create table public.championship_entry_members (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null,
  category_id uuid not null,
  entry_id uuid not null,
  rider_label text not null check(length(btrim(rider_label)) between 1 and 120),
  club_id uuid references public.clubs(id) on delete restrict,
  user_id uuid references auth.users(id) on delete set null,
  source_url text check(public.is_public_source_url(source_url)),
  foreign key(edition_id,category_id,entry_id) references public.championship_entries(edition_id,category_id,id) on delete restrict,
  unique(entry_id,rider_label)
);
create index championship_entry_members_edition_idx on public.championship_entry_members(edition_id,entry_id);
create index championship_entry_member_user_idx on public.championship_entry_members(user_id) where user_id is not null;

create table public.championship_draws (
  edition_id uuid not null,
  category_id uuid not null,
  meeting_id uuid not null,
  entry_id uuid not null,
  riding_number integer not null check(riding_number between 1 and 999),
  foreign key(edition_id,category_id,meeting_id) references public.championship_meetings(edition_id,category_id,id) on delete restrict,
  foreign key(edition_id,category_id,entry_id) references public.championship_entries(edition_id,category_id,id) on delete restrict,
  primary key(meeting_id,entry_id),
  unique(meeting_id,riding_number)
);
create index championship_draws_edition_idx on public.championship_draws(edition_id);

create table public.championship_resources (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.championship_editions(id) on delete restrict,
  title text not null check(length(btrim(title)) between 1 and 180),
  publisher text not null check(length(btrim(publisher)) between 1 and 120),
  url text not null check(public.is_public_source_url(url)),
  content_type text not null check(content_type in ('report','video','draw','regulations','entry_form','organiser','results','preview')),
  regulation_id uuid references public.regulation_documents(id) on delete restrict,
  unique(edition_id,url)
);

alter table public.championship_series enable row level security;
alter table public.championship_editions enable row level security;
alter table public.competition_teams enable row level security;
alter table public.championship_entry_members enable row level security;
revoke all on public.championship_series,public.championship_editions,public.competition_teams,public.championship_entry_members from public,anon,authenticated;
grant select on public.championship_series,public.championship_editions,public.competition_teams to anon,authenticated;
grant insert,update on public.championship_series to authenticated;
grant insert(series_id,name,season,organiser,country_code,region,league_id,host_club_id,starts_on,ends_on,entry_deadline,entry_url,description),
  update(series_id,name,season,organiser,starts_on,ends_on,entry_deadline,entry_url,description)
  on public.championship_editions to authenticated;
grant insert on public.competition_teams to authenticated;
grant select,insert,update(rider_label,club_id,user_id,source_url),delete on public.championship_entry_members to authenticated;
create policy "Series for visible editions" on public.championship_series for select to anon,authenticated
using (exists(select from public.championship_editions c where c.series_id=championship_series.id and competition_private.can_read_championship(c.id)));
create policy "Global administrators manage series" on public.championship_series for all to authenticated
using ((select public.is_app_admin())) with check ((select public.is_app_admin()));
create policy "Read visible editions" on public.championship_editions for select to anon,authenticated
using (competition_private.can_read_championship(id));
create policy "Create draft in scope" on public.championship_editions for insert to authenticated
with check (competition_private.has_championship_scope('manage_championships',null,country_code,region,league_id,host_club_id));
create policy "Edit edition in scope" on public.championship_editions for update to authenticated
using (competition_private.can_manage_championship(id,'manage_championships'))
with check (competition_private.can_manage_championship(id,'manage_championships'));
create policy "Read approved team names" on public.competition_teams for select to anon,authenticated
using (edition_id is null or competition_private.can_read_championship(edition_id));
create policy "Organisers register competition teams" on public.competition_teams for insert to authenticated
with check ((select public.is_app_admin())
  or competition_private.can_manage_championship(edition_id,'manage_championship_entries'));
create policy "Organisers maintain private event rosters" on public.championship_entry_members for all to authenticated
using (competition_private.can_manage_championship(edition_id,'manage_championship_entries'))
with check (competition_private.can_manage_championship(edition_id,'manage_championship_entries'));

do $$
declare item record;
begin
  for item in select * from (values ('championship_categories','manage_championships'),('championship_stages','manage_championships'),
    ('championship_meetings','manage_championships'),('championship_entries','manage_championship_entries'),
    ('championship_draws','manage_championship_entries'),('championship_resources','manage_championships')) t(table_name,permission)
  loop
    execute format('alter table public.%I enable row level security',item.table_name);
    execute format('revoke all on public.%I from public,anon,authenticated',item.table_name);
    execute format('grant select on public.%I to anon,authenticated',item.table_name);
    execute format('grant insert,update,delete on public.%I to authenticated',item.table_name);
    execute format('create policy "Read visible editions" on public.%I for select to anon,authenticated using (competition_private.can_read_championship(edition_id))',item.table_name);
    execute format('create policy "Manage assigned editions" on public.%I for all to authenticated using (competition_private.can_manage_championship(edition_id,%L)) with check (competition_private.can_manage_championship(edition_id,%L))',item.table_name,item.permission,item.permission);
  end loop;
end;
$$;

create function competition_private.guard_championship_structure() returns trigger
language plpgsql security definer set search_path='' as $$
declare j jsonb := case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end;
        c public.championship_editions;
        e public.club_events;
begin
  select * into c from public.championship_editions where id=(j->>'edition_id')::uuid for update;
  if tg_op='UPDATE' and (to_jsonb(old)->'edition_id',to_jsonb(old)->'category_id',to_jsonb(old)->'id')
      is distinct from (j->'edition_id',j->'category_id',j->'id') then
    raise exception 'Championship resource identities cannot change';
  end if;
  if c.status in ('completed','cancelled') then raise exception 'This championship is closed'; end if;
  if tg_table_name in ('championship_categories','championship_stages') and c.status<>'draft' then
    raise exception 'Published stage structures are locked';
  end if;
  if tg_table_name='championship_entries' and tg_op<>'DELETE'
      and j->>'display_name' is not null and exists(select from public.championship_categories
        where id=(j->>'category_id')::uuid and protected_entries) then
    raise exception 'Use the entry code for a protected category';
  end if;
  if tg_table_name='championship_meetings' and tg_op<>'DELETE' then
    select * into e from public.club_events where id=(j->>'event_id')::uuid;
    if e.event_type is distinct from 'match' or e.event_timestamp is null or e.event_timezone is null or e.timezone_review_reason is not null
      or (e.event_timestamp at time zone e.event_timezone)::date not between c.starts_on and c.ends_on
      then raise exception 'Select a verified timezone-aware fixture within the championship dates'; end if;
    if not (public.has_permission('manage_fixtures',e.club_id,e.competition)
       or public.has_club_role(e.club_id,array['club_secretary','manager']::public.user_role[])) then
      raise exception 'This change also requires fixture editing permission';
    end if;
    if tg_op='UPDATE' and old.event_id is distinct from new.event_id then
      raise exception 'Fixture identity cannot change';
    end if;
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;
revoke execute on function competition_private.guard_championship_structure() from public,anon,authenticated;
do $$
declare t text;
begin
  foreach t in array array['championship_categories','championship_stages','championship_meetings',
    'championship_entries','championship_draws','championship_resources']
  loop
    execute format('create trigger championship_guard before insert or update or delete on public.%I for each row execute function competition_private.guard_championship_structure()',t);
    if t <> 'championship_draws' then
      execute format('create trigger championship_audit after insert or update or delete on public.%I for each row execute function competition_private.audit_competition_resource()',t);
    end if;
  end loop;
end;
$$;

create function competition_private.touch_championship_edition() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if old.status in ('completed','cancelled') then raise exception 'This championship is closed'; end if;
  if (old.starts_on,old.ends_on) is distinct from (new.starts_on,new.ends_on) and exists (
    select from public.championship_meetings m join public.club_events e on e.id=m.event_id
    where m.edition_id=old.id and (e.event_timestamp at time zone e.event_timezone)::date not between new.starts_on and new.ends_on
  ) then raise exception 'The date range must include every linked fixture'; end if;
  new.revision:=old.revision+1;
  return new;
end;
$$;
revoke execute on function competition_private.touch_championship_edition() from public,anon,authenticated;
create trigger touch_championship_edition before update on public.championship_editions
for each row execute function competition_private.touch_championship_edition();

create function competition_private.guard_championship_fixture_schedule() returns trigger
language plpgsql security definer set search_path='' as $$
declare c public.championship_editions;
begin
  if (old.event_timestamp,old.event_timezone,old.timezone_review_reason,old.venue) is not distinct from
      (new.event_timestamp,new.event_timezone,new.timezone_review_reason,new.venue) then return new; end if;
  select ce.* into c from public.championship_meetings m join public.championship_editions ce on ce.id=m.edition_id
  where m.event_id=old.id;
  if not found then return new; end if;
  if c.status in ('completed','cancelled') or new.event_timestamp is null or new.event_timezone is null
    or new.timezone_review_reason is not null
    or (new.event_timestamp at time zone new.event_timezone)::date not between c.starts_on and c.ends_on
    then raise exception 'This change conflicts with the linked championship schedule'; end if;
  return new;
end;
$$;
revoke execute on function competition_private.guard_championship_fixture_schedule() from public,anon,authenticated;
create trigger guard_championship_fixture_schedule before update of event_timestamp,event_timezone,timezone_review_reason,venue
on public.club_events for each row execute function competition_private.guard_championship_fixture_schedule();
