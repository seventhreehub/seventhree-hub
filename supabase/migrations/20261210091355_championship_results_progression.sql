create table public.championship_result_revisions (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null,
  category_id uuid not null,
  meeting_id uuid not null,
  revision integer not null check(revision>0),
  request_id uuid not null unique,
  reason text check(length(reason)<=500),
  published_at timestamptz not null default now(),
  foreign key(edition_id,category_id,meeting_id) references public.championship_meetings(edition_id,category_id,id) on delete restrict,
  unique(meeting_id,revision),
  unique(edition_id,category_id,id)
);
create index championship_result_revisions_edition_idx on public.championship_result_revisions(edition_id,category_id);
create table public.championship_result_rows (
  edition_id uuid not null,
  category_id uuid not null,
  result_id uuid not null,
  entry_id uuid not null,
  finishing_position integer check(finishing_position between 1 and 999),
  points numeric(10,3),
  outcome text not null check(outcome in ('finished','withdrawn','absent','disqualified')),
  check((outcome='finished')=(finishing_position is not null)),
  foreign key(edition_id,category_id,result_id) references public.championship_result_revisions(edition_id,category_id,id) on delete restrict,
  foreign key(edition_id,category_id,entry_id) references public.championship_entries(edition_id,category_id,id) on delete restrict,
  primary key(result_id,entry_id)
);
create index championship_result_rows_edition_idx on public.championship_result_rows(edition_id,category_id);

create table public.championship_routes (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null,
  category_id uuid not null,
  target_stage_id uuid not null,
  title text not null check(length(btrim(title)) between 1 and 120),
  method text not null check(method in ('position','points','aggregate','overall_ranking','manual','direct','seeded','run_off')),
  places integer not null check(places between 1 and 999),
  required_points numeric(10,3),
  rule_source text check(public.is_public_source_url(rule_source)),
  foreign key(edition_id,category_id,target_stage_id) references public.championship_stages(edition_id,category_id,id) on delete restrict,
  unique(edition_id,category_id,id),
  check(method in ('manual','direct','seeded') or rule_source is not null)
);
create index championship_routes_edition_idx on public.championship_routes(edition_id);
create table public.championship_route_sources (
  edition_id uuid not null,
  category_id uuid not null,
  route_id uuid not null,
  source_meeting_id uuid not null,
  foreign key(edition_id,category_id,route_id) references public.championship_routes(edition_id,category_id,id) on delete restrict,
  foreign key(edition_id,category_id,source_meeting_id) references public.championship_meetings(edition_id,category_id,id) on delete restrict,
  primary key(route_id,source_meeting_id)
);
create index championship_route_sources_edition_idx on public.championship_route_sources(edition_id);
create index championship_route_source_meeting_idx on public.championship_route_sources(source_meeting_id);

create table public.championship_qualifiers (
  edition_id uuid not null,
  category_id uuid not null,
  route_id uuid not null,
  target_stage_id uuid not null,
  entry_id uuid not null,
  confirmed_at timestamptz not null default now(),
  reason text not null check(length(btrim(reason)) between 1 and 500),
  source_revisions jsonb not null,
  foreign key(edition_id,category_id,route_id) references public.championship_routes(edition_id,category_id,id) on delete restrict,
  foreign key(edition_id,category_id,target_stage_id) references public.championship_stages(edition_id,category_id,id) on delete restrict,
  foreign key(edition_id,category_id,entry_id) references public.championship_entries(edition_id,category_id,id) on delete restrict,
  primary key(target_stage_id,entry_id)
);
create index championship_qualifiers_edition_idx on public.championship_qualifiers(edition_id,route_id);

do $$
declare t text;
begin
  foreach t in array array['championship_result_revisions','championship_result_rows','championship_routes',
    'championship_route_sources','championship_qualifiers']
  loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('grant select on public.%I to anon,authenticated',t);
    execute format('create policy "Read visible editions" on public.%I for select to anon,authenticated using (competition_private.can_read_championship(edition_id))',t);
  end loop;
  foreach t in array array['championship_routes','championship_route_sources']
  loop
    execute format('grant insert,update,delete on public.%I to authenticated',t);
    execute format('create policy "Organisers configure routes" on public.%I for all to authenticated using (competition_private.can_manage_championship(edition_id,''manage_championships'')) with check (competition_private.can_manage_championship(edition_id,''manage_championships''))',t);
  end loop;
end;
$$;

revoke select on public.championship_result_revisions,public.championship_qualifiers from anon,authenticated;
grant select(id,edition_id,category_id,meeting_id,revision,published_at) on public.championship_result_revisions to anon,authenticated;
grant select(edition_id,category_id,route_id,target_stage_id,entry_id,confirmed_at) on public.championship_qualifiers to anon,authenticated;

create function competition_private.guard_championship_progression() returns trigger
language plpgsql security definer set search_path='' as $$
declare j jsonb := case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end;
        status_now text;
begin
  select c.status into status_now from public.championship_editions c where id=(j->>'edition_id')::uuid for update;
  if tg_table_name in ('championship_routes','championship_route_sources') and status_now<>'draft' then
    raise exception 'Published progression routes are locked';
  end if;
  if tg_table_name='championship_draws' and exists(select from public.championship_result_revisions
    where meeting_id=(j->>'meeting_id')::uuid or meeting_id=(to_jsonb(old)->>'meeting_id')::uuid)
    then raise exception 'An official result already uses this draw'; end if;
  if tg_op='DELETE' then return old; end if;
  if tg_table_name='championship_route_sources' and not exists(
    select from public.championship_routes r
    join public.championship_stages target on target.id=r.target_stage_id
    join public.championship_meetings m on m.id=(j->>'source_meeting_id')::uuid
    join public.championship_stages source on source.id=m.stage_id
    where r.id=(j->>'route_id')::uuid and source.stage_no<target.stage_no
  ) then raise exception 'Qualification must lead to a later stage in the same category'; end if;

  return new;
end;
$$;
revoke execute on function competition_private.guard_championship_progression() from public,anon,authenticated;
create trigger guard_stage_route before insert or update or delete on public.championship_routes
for each row execute function competition_private.guard_championship_progression();
create trigger guard_stage_route_source before insert or update or delete on public.championship_route_sources
for each row execute function competition_private.guard_championship_progression();
create trigger guard_official_draw before insert or update or delete on public.championship_draws
for each row execute function competition_private.guard_championship_progression();

create function competition_private.set_championship_status(p_edition uuid,p_status text,p_revision integer) returns void
language plpgsql security definer set search_path='' as $$
declare c public.championship_editions;
begin
  if not competition_private.can_manage_championship(p_edition,'manage_championships') then
    raise exception using errcode='42501',message='Championship management permission required';
  end if;
  select * into c from public.championship_editions where id=p_edition for update;
  if c.revision<>p_revision then raise exception 'Edition changed, reload and retry'; end if;
  if not ((c.status='draft' and p_status='published') or (c.status='published' and p_status in ('completed','cancelled'))) then
    raise exception 'Unsupported status transition';
  end if;
  if p_status='published' and (
    not exists(select from public.championship_categories where edition_id=p_edition)
    or exists(select from public.championship_categories cat where cat.edition_id=p_edition
      and not exists(select from public.championship_stages s where s.category_id=cat.id))
    or exists(select from public.championship_stages s where s.edition_id=p_edition
      and not exists(select from public.championship_meetings m where m.stage_id=s.id))
    or exists(select from public.championship_stages s where s.edition_id=p_edition
      and exists(select from public.championship_stages prior where prior.category_id=s.category_id and prior.stage_no<s.stage_no)
      and not exists(select from public.championship_routes r where r.target_stage_id=s.id))
    or exists(select from public.championship_routes r where r.edition_id=p_edition and r.method not in ('manual','direct','seeded')
      and not exists(select from public.championship_route_sources rs where rs.route_id=r.id))
    or exists(select from public.championship_route_sources rs join public.championship_routes r on r.id=rs.route_id
      join public.championship_meetings m on m.id=rs.source_meeting_id join public.championship_stages from_stage on from_stage.id=m.stage_id
      join public.championship_stages to_stage on to_stage.id=r.target_stage_id
      where r.edition_id=p_edition and from_stage.stage_no>=to_stage.stage_no)
  ) then raise exception 'Complete every category, stage, meeting and qualification route before publishing'; end if;
  if p_status='completed' and exists(select from public.championship_meetings m
    where m.edition_id=p_edition and m.status<>'cancelled' and
    not exists(select from public.championship_result_revisions r where r.meeting_id=m.id)) then
    raise exception 'A meeting still needs an official result'; end if;
  update public.championship_editions set status=p_status,revision=revision+1 where id=p_edition;
end;
$$;
create trigger audit_championship_status after update of status on public.championship_editions
for each row execute function competition_private.audit_competition_resource();

create function competition_private.championship_affected_stages(p_meeting uuid) returns table(stage_id uuid,title text,has_draw boolean,has_result boolean)
language sql stable security invoker set search_path='' as $$
  with recursive affected(stage_id) as (
    select r.target_stage_id from public.championship_route_sources rs join public.championship_routes r on r.id=rs.route_id
      where rs.source_meeting_id=p_meeting
    union
    select r.target_stage_id from affected a join public.championship_meetings m on m.stage_id=a.stage_id
    join public.championship_route_sources rs on rs.source_meeting_id=m.id
    join public.championship_routes r on r.id=rs.route_id
  )
  select s.id,s.title,exists(select from public.championship_meetings m join public.championship_draws d on d.meeting_id=m.id where m.stage_id=s.id),
    exists(select from public.championship_meetings m join public.championship_result_revisions r on r.meeting_id=m.id where m.stage_id=s.id)
    from affected a join public.championship_stages s on s.id=a.stage_id order by s.stage_no
$$;
create function competition_private.publish_championship_result(p_meeting uuid,p_expected integer,p_request uuid,p_rows jsonb,p_reason text,p_reconciled boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare m public.championship_meetings; c public.championship_editions; revision_now integer; result_id uuid;
begin
  select * into m from public.championship_meetings where id=p_meeting;
  if not found or not competition_private.can_manage_championship(m.edition_id,'publish_championship_results') then
    raise exception using errcode='42501',message='Official result permission required';
  end if;
  select * into c from public.championship_editions where id=m.edition_id for update;
  select * into m from public.championship_meetings where id=p_meeting;
  select id into result_id from public.championship_result_revisions where request_id=p_request and meeting_id=p_meeting;
  if result_id is not null then return result_id; end if;
  if c.status<>'published' or m.status<>'scheduled' then raise exception 'This meeting cannot publish results'; end if;
  if exists(select from public.club_events where id=m.event_id and is_live) then raise exception 'End live scoring before publishing the official result'; end if;
  select coalesce(max(revision),0) into revision_now from public.championship_result_revisions where meeting_id=p_meeting;
  if revision_now<>p_expected then raise exception 'The result changed. Reopen it before saving'; end if;
  if revision_now>0 and nullif(btrim(p_reason),'') is null then raise exception 'Record the reason for correcting the result'; end if;
  if revision_now>0 and exists(select from competition_private.championship_affected_stages(p_meeting) a
      where a.has_draw or a.has_result or exists(select from public.championship_qualifiers q where q.target_stage_id=a.stage_id))
     and not (coalesce(p_reconciled,false) and competition_private.can_manage_championship(m.edition_id,'confirm_championship_progression'))
    then raise exception 'Downstream decisions exist. Review and explicitly reconcile before recording the correction'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) not between 1 and 1000 then
    raise exception 'Enter at least one result row';
  end if;
  if (select count(*) from public.championship_draws d where d.meeting_id=p_meeting)<>jsonb_array_length(p_rows)
     or exists(select from jsonb_to_recordset(p_rows) x(entry_id uuid)
       where not exists(select from public.championship_draws d where d.meeting_id=p_meeting and d.entry_id=x.entry_id)) then
    raise exception 'Confirm the draw and record every drawn entry before publishing';
  end if;
  insert into public.championship_result_revisions(edition_id,category_id,meeting_id,revision,request_id,reason)
    values(m.edition_id,m.category_id,m.id,revision_now+1,p_request,nullif(btrim(p_reason),'')) returning id into result_id;
  insert into public.championship_result_rows(edition_id,category_id,result_id,entry_id,finishing_position,points,outcome)
    select m.edition_id,m.category_id,result_id,x.entry_id,x.finishing_position,x.points,x.outcome
    from jsonb_to_recordset(p_rows) x(entry_id uuid,finishing_position integer,points numeric,outcome text);
  insert into public.audit_logs(actor_id,actor_name,action,entity_type,entity_id,details)
    values (auth.uid(),coalesce((select full_name from public.profiles where id=auth.uid()),'Organiser'),
      case when revision_now=0 then 'publish_championship_result' else 'correct_championship_result' end,
      'championship_result',result_id::text,'Meeting '||m.id::text||', revision '||(revision_now+1)::text);
  return result_id;
end;
$$;

create function competition_private.preview_championship_route(p_route uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare r public.championship_routes; pending integer; result jsonb; inputs jsonb;
begin
  select * into r from public.championship_routes where id=p_route;
  if not found or not (competition_private.can_manage_championship(r.edition_id,'manage_championships')
    or competition_private.can_manage_championship(r.edition_id,'confirm_championship_progression')) then
    raise exception using errcode='42501',message='Progression permission required';
  end if;
  select count(*) filter(where u.id is null),
    coalesce(jsonb_object_agg(rs.source_meeting_id,u.id) filter(where u.id is not null),'{}'::jsonb)
    into pending,inputs
  from public.championship_route_sources rs
  left join lateral (select id from public.championship_result_revisions v where v.meeting_id=rs.source_meeting_id
    order by revision desc limit 1) u on true
  where rs.route_id=r.id;
  if r.method in ('position','run_off') and (select count(*) from jsonb_object_keys(inputs))>1 then
    raise exception 'Position and run-off routes require exactly one source meeting';
  end if;
  with measured as (
    select rr.entry_id,
      case when r.method in ('position','run_off') then -min(rr.finishing_position)::numeric
           when r.method='aggregate' then sum(rr.points)
           else max(rr.points) end as metric
    from jsonb_each_text(inputs) source
    join public.championship_result_rows rr on rr.result_id=source.value::uuid and rr.outcome='finished'
    where r.method in ('position','run_off','aggregate','points','overall_ranking')
    group by rr.entry_id
    union all
    select e.id,0::numeric from public.championship_entries e where r.method in ('manual','direct','seeded')
      and e.category_id=r.category_id and (r.method<>'seeded' or e.status='seeded')
  ), ranked as (
    select m.*,e.entry_code,e.display_name,e.status,rank() over(order by m.metric desc nulls last) as pos,
      count(*) over(partition by m.metric) as tied
    from measured m join public.championship_entries e on e.id=m.entry_id
    where e.status not in ('withdrawn','replaced')
       and ((r.method in ('manual','direct')) or (m.metric is not null and e.status<>'reserve'))
       and (r.required_points is null or m.metric>=r.required_points)
  )
  select coalesce(jsonb_agg(jsonb_build_object('entry_id',entry_id,'entry_code',entry_code,'display_name',display_name,
    'rank',pos,'value',case when r.method in ('position','run_off') then -metric else metric end,
    'decision',case when r.method in ('manual','direct','seeded') then 'manual' when pending>0 then 'pending'
         when pos>r.places then 'below_boundary' when pos+tied-1>r.places then 'boundary_tie' else 'eligible' end)
    order by pos,entry_code),'[]'::jsonb) into result from ranked;
  return jsonb_build_object('pending',pending,'sources',inputs,'candidates',result,'places',r.places);
end;
$$;

create function competition_private.confirm_championship_route(p_route uuid,p_entries uuid[],p_sources jsonb,p_reason text)
returns integer language plpgsql security definer set search_path='' as $$
declare r public.championship_routes; report jsonb; count_added integer; current_edition_status text;
begin
  select * into r from public.championship_routes where id=p_route;
  if not found or not competition_private.can_manage_championship(r.edition_id,'confirm_championship_progression')
    then raise exception using errcode='42501',message='Progression confirmation permission required'; end if;
  select status into current_edition_status from public.championship_editions where id=r.edition_id for update;
  report:=competition_private.preview_championship_route(p_route);
  if current_edition_status<>'published' then raise exception 'Publish the championship first'; end if;
  if p_sources is distinct from report->'sources' then raise exception 'Results changed; preview the route again'; end if;
  if nullif(btrim(p_reason),'') is null then raise exception 'Record the official decision or reason'; end if;
  if (report->>'pending')::integer>0 then raise exception 'Source results are still pending'; end if;
  if cardinality(p_entries) is distinct from r.places or
    (select count(distinct e) from unnest(p_entries) e)<>r.places
    then raise exception 'Select the exact configured number of distinct qualifiers'; end if;
  if exists(select from unnest(p_entries) id where not exists(
      select from jsonb_array_elements(report->'candidates') a
      where (a->>'entry_id')::uuid=id and a->>'decision' in ('eligible','manual','boundary_tie'))) then
    raise exception 'The selection includes an ineligible entrant'; end if;
  if exists(select from jsonb_array_elements(report->'candidates') a
    where a->>'decision'='eligible' and not ((a->>'entry_id')::uuid=any(p_entries))) then
    raise exception 'An unambiguously eligible participant was omitted'; end if;
  if exists(select from public.championship_qualifiers where route_id=r.id) then
    if (select array_agg(entry_id order by entry_id) from public.championship_qualifiers where route_id=r.id)
       =(select array_agg(id order by id) from unnest(p_entries) id)
       and not exists(select from public.championship_qualifiers where route_id=r.id and source_revisions is distinct from p_sources) then
      return 0;
    end if;
    raise exception 'This route is already confirmed. Reconcile the official decision before changing entries';
  end if;
  if exists(select from public.championship_meetings m join public.championship_result_revisions v on v.meeting_id=m.id
    where m.stage_id=r.target_stage_id) then raise exception 'The destination already has an official result'; end if;
  insert into public.championship_qualifiers(edition_id,category_id,route_id,target_stage_id,entry_id,reason,source_revisions)
    select r.edition_id,r.category_id,r.id,r.target_stage_id,id,btrim(p_reason),p_sources from unnest(p_entries) id;
  get diagnostics count_added=row_count;
  insert into public.audit_logs(actor_id,actor_name,action,entity_type,entity_id,details)
    values (auth.uid(),coalesce((select full_name from public.profiles where id=auth.uid()),'Organiser'),
      'confirm_championship_route','championship_route',r.id::text,btrim(p_reason));
  return count_added;
end;
$$;

create function public.set_championship_status(p_edition uuid,p_status text,p_revision integer) returns void
language sql security invoker set search_path='' as $$
  select competition_private.set_championship_status(p_edition,p_status,p_revision);
$$;
create function public.championship_affected_stages(p_meeting uuid) returns table(stage_id uuid,title text,has_draw boolean,has_result boolean)
language sql stable security invoker set search_path='' as $$
  select * from competition_private.championship_affected_stages(p_meeting);
$$;
create function public.publish_championship_result(p_meeting uuid,p_expected integer,p_request uuid,p_rows jsonb,p_reason text default null,p_reconciled boolean default false)
returns uuid language sql security invoker set search_path='' as $$
  select competition_private.publish_championship_result(p_meeting,p_expected,p_request,p_rows,p_reason,p_reconciled);
$$;
create function public.preview_championship_route(p_route uuid) returns jsonb
language sql stable security invoker set search_path='' as $$ select competition_private.preview_championship_route(p_route); $$;
create function public.confirm_championship_route(p_route uuid,p_entries uuid[],p_sources jsonb,p_reason text) returns integer
language sql security invoker set search_path='' as $$ select competition_private.confirm_championship_route(p_route,p_entries,p_sources,p_reason); $$;

do $$
declare s text; spec text;
begin
  foreach s in array array['public','competition_private'] loop
    foreach spec in array array['set_championship_status(uuid,text,integer)','championship_affected_stages(uuid)',
      'publish_championship_result(uuid,integer,uuid,jsonb,text,boolean)','preview_championship_route(uuid)',
      'confirm_championship_route(uuid,uuid[],jsonb,text)'] loop
      execute format('revoke execute on function %I.%s from public,anon',s,spec);
      execute format('grant execute on function %I.%s to authenticated',s,spec);
    end loop;
  end loop;
end;
$$;
