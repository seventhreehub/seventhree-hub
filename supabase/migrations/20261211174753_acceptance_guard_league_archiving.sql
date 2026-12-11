alter table public.leagues add column archived_at timestamptz;

create function competition_private.guard_league_removal() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  -- These two legacy dependencies reference a competition by name.
  lock table public.club_events, public.league_standings in share mode;
  if exists (select from public.club_events where lower(competition)=lower(old.name))
    or exists (select from public.league_standings where lower(league_name)=lower(old.name))
    or exists (select from public.standings_seasons where league_id=old.id)
    or exists (select from public.championship_editions where league_id=old.id)
    or exists (select from public.league_regulations where league_id=old.id)
    or exists (select from public.featured_posts where league_id=old.id)
    or exists (select from public.admin_grants where scope_type='league' and scope_value in (old.id::text,old.name))
  then raise exception 'This league is referenced by existing records. Archive it to preserve its history.'; end if;
  return old;
end;
$$;
revoke execute on function competition_private.guard_league_removal() from public,anon,authenticated;
create trigger guard_league_removal before delete on public.leagues
for each row execute function competition_private.guard_league_removal();

create function competition_private.reject_archived_fixture_competition() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_op='UPDATE' and new.competition is not distinct from old.competition then return new; end if;
  if exists(select from public.leagues where lower(name)=lower(new.competition) and archived_at is not null) then
    raise exception 'Choose an active competition. This league is archived.';
  end if;
  return new;
end;
$$;
create trigger reject_archived_fixture_competition before insert or update of competition on public.club_events
for each row execute function competition_private.reject_archived_fixture_competition();
