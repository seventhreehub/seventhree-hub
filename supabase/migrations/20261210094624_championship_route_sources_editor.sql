create function public.set_championship_route_sources(p_route uuid,p_meetings uuid[])
returns integer language plpgsql security invoker set search_path='' as $$
declare r public.championship_routes;
begin
  select * into r from public.championship_routes where id=p_route for update;
  if not found or not competition_private.can_manage_championship(r.edition_id,'manage_championships') then
    raise exception using errcode='42501',message='Championship management permission required';
  end if;
  if (p_meetings is null)
    or (r.method in ('position','run_off','points') and cardinality(p_meetings)<>1)
    or (r.method in ('aggregate','overall_ranking') and cardinality(p_meetings)<2)
    then raise exception 'Select the required number of source meetings'; end if;
  if exists(select from public.championship_route_sources s where s.route_id=p_route
    and not (s.source_meeting_id=any(p_meetings))) then
    raise exception 'Remove the obsolete source explicitly before saving the revised selection';
  end if;
  insert into public.championship_route_sources(edition_id,category_id,route_id,source_meeting_id)
    select r.edition_id,r.category_id,r.id,m from unnest(p_meetings) m
    on conflict(route_id,source_meeting_id) do nothing;
  return cardinality(p_meetings);
end;
$$;
revoke execute on function public.set_championship_route_sources(uuid,uuid[]) from public,anon;
grant execute on function public.set_championship_route_sources(uuid,uuid[]) to authenticated;
