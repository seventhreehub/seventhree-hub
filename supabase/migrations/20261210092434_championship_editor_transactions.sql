-- Create a route and all source links in one transaction under the existing RLS policies.
create function public.add_championship_route(p_edition uuid,p_category uuid,p_target uuid,p_title text,
  p_method text,p_places integer,p_source text,p_meetings uuid[])
returns uuid language plpgsql security invoker set search_path='' as $$
declare route uuid;
begin
  if (p_method in ('position','run_off','points') and cardinality(p_meetings) is distinct from 1)
    or (p_method in ('aggregate','overall_ranking') and coalesce(cardinality(p_meetings),0)<2)
    then raise exception 'Select the required number of source meetings for this method'; end if;
  insert into public.championship_routes(edition_id,category_id,target_stage_id,title,method,places,rule_source)
  values(p_edition,p_category,p_target,btrim(p_title),p_method,p_places,p_source) returning id into route;
  insert into public.championship_route_sources(edition_id,category_id,route_id,source_meeting_id)
  select p_edition,p_category,route,m from unnest(p_meetings) m;
  return route;
end;
$$;
revoke execute on function public.add_championship_route(uuid,uuid,uuid,text,text,integer,text,uuid[]) from public,anon;
grant execute on function public.add_championship_route(uuid,uuid,uuid,text,text,integer,text,uuid[]) to authenticated;

create function public.duplicate_championship_structure(p_source uuid,p_name text,p_season text,p_start date,p_end date)
returns uuid language plpgsql security invoker set search_path='' as $$
declare src public.championship_editions;
        cat public.championship_categories;
        stage public.championship_stages;
        target uuid; mapped_category uuid; mapped_stage uuid;
begin
  if not competition_private.can_manage_championship(p_source,'manage_championships') then
    raise exception using errcode='42501',message='Championship management permission required';
  end if;
  select * into src from public.championship_editions where id=p_source;
  insert into public.championship_editions(series_id,name,season,organiser,country_code,region,league_id,host_club_id,starts_on,ends_on,description)
  values(src.series_id,p_name,p_season,src.organiser,src.country_code,src.region,src.league_id,src.host_club_id,p_start,p_end,src.description)
  returning id into target;
  for cat in select * from public.championship_categories where edition_id=p_source loop
    insert into public.championship_categories(edition_id,title,format,protected_entries)
    values(target,cat.title,cat.format,cat.protected_entries) returning id into mapped_category;
    for stage in select * from public.championship_stages where category_id=cat.id order by stage_no loop
      insert into public.championship_stages(edition_id,category_id,title,kind,stage_no,scoring_mode)
      values(target,mapped_category,stage.title,stage.kind,stage.stage_no,stage.scoring_mode) returning id into mapped_stage;
      insert into public.championship_routes(edition_id,category_id,target_stage_id,title,method,places,required_points,rule_source)
      select target,mapped_category,mapped_stage,title,method,places,required_points,rule_source
      from public.championship_routes where target_stage_id=stage.id;
    end loop;
  end loop;
  return target;
end;
$$;
revoke execute on function public.duplicate_championship_structure(uuid,text,text,date,date) from public,anon;
grant execute on function public.duplicate_championship_structure(uuid,text,text,date,date) to authenticated;

create function competition_private.protect_published_championship_meeting() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if exists(select from public.championship_result_revisions where meeting_id=old.id) then
    raise exception 'An official result already exists for this meeting';
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;
revoke execute on function competition_private.protect_published_championship_meeting() from public,anon,authenticated;
create trigger lock_published_championship_meeting before update or delete on public.championship_meetings
for each row execute function competition_private.protect_published_championship_meeting();

-- Never permit a published category to start broadcasting private rider labels.
create function competition_private.guard_championship_entry_edit() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if exists(select from public.championship_result_rows where entry_id=old.id) and
    (tg_op='DELETE' or (old.entry_code,old.display_name,old.team_id,old.club_id) is
      distinct from (new.entry_code,new.display_name,new.team_id,new.club_id)) then
    raise exception 'The sporting identity on an official result is locked';
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;
revoke execute on function competition_private.guard_championship_entry_edit() from public,anon,authenticated;
create trigger lock_published_championship_entry before update or delete on public.championship_entries
for each row execute function competition_private.guard_championship_entry_edit();

create trigger audit_championship_route after insert or update or delete on public.championship_routes
for each row execute function competition_private.audit_competition_resource();
