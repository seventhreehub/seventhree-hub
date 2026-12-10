-- Expose only evidence of publication, not the publisher or notification state.
create function competition_private.fixture_has_official_result(p_event uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select from public.match_result_publications p where p.event_id=p_event);
$$;
create function public.fixture_has_official_result(p_event uuid) returns boolean
language sql stable security invoker set search_path='' as $$
  select exists(select from public.club_events e
    where e.id=p_event and e.event_type='match' and not e.is_live and
      (nullif(btrim(e.result_summary),'') is not null or (case when jsonb_typeof(e.individual_scores)='array' then jsonb_array_length(e.individual_scores)>0 else false end)))
    and competition_private.fixture_has_official_result(p_event);
$$;
revoke execute on function competition_private.fixture_has_official_result(uuid),public.fixture_has_official_result(uuid) from public;
grant execute on function competition_private.fixture_has_official_result(uuid),public.fixture_has_official_result(uuid) to anon,authenticated;
