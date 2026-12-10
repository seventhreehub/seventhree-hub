-- Isolated Phase 3 only. Synthetic scenarios in a transaction.
begin;
insert into auth.users(id) values ('66200000-0000-4000-8000-000000000001'),('66200000-0000-4000-8000-000000000002');
insert into public.profiles(id,full_name,base_roles) values
 ('66200000-0000-4000-8000-000000000001','Synthetic championship director',array['admin']::public.user_role[]),
 ('66200000-0000-4000-8000-000000000002','Synthetic Australian administrator',array['rider']::public.user_role[])
on conflict(id) do update set base_roles=excluded.base_roles;
insert into public.admin_grants(user_id,permission,scope_type,scope_value) values
 ('66200000-0000-4000-8000-000000000002','manage_championships','country','AU');

insert into public.club_events(id,event_type,title,event_date,event_timestamp,event_timezone)
select f.id,'match',f.title,to_char(f.stamp at time zone f.zone,'Dy FMDD Mon YYYY "•" HH24:MI'),f.stamp,f.zone
from (values
 ('66200000-0000-4000-8000-000000000011'::uuid,'Synthetic qualifying A','2027-01-01 02:30+00'::timestamptz,'Australia/Adelaide'),
 ('66200000-0000-4000-8000-000000000012'::uuid,'Synthetic qualifying B','2027-01-01 02:30+00'::timestamptz,'Australia/Adelaide'),
 ('66200000-0000-4000-8000-000000000013'::uuid,'Synthetic final','2027-01-02 10:00+00'::timestamptz,'Europe/London'),
 ('66200000-0000-4000-8000-000000000014'::uuid,'Synthetic unrelated old fixture','2026-01-02 10:00+00'::timestamptz,'Europe/London')
) f(id,title,stamp,zone);

set local role authenticated;
select set_config('request.jwt.claim.sub','66200000-0000-4000-8000-000000000001',true);
do $$
declare au uuid; uk uuid; cat uuid; qual uuid; final uuid; a uuid; b uuid; c uuid;
        ea uuid; eb uuid; ec uuid; route uuid; report jsonb; revision_id uuid; again uuid; run uuid;
        input jsonb;
begin
  insert into public.championship_editions(name,season,organiser,country_code,region,starts_on,ends_on)
    values('Synthetic SA State Championship','2026/27','Fixture QA','AU','South Australia','2026-12-31','2027-01-03') returning id into au;
  insert into public.championship_editions(name,season,organiser,country_code,starts_on,ends_on)
    values('Synthetic UK Championship','2027','Fixture QA','GB','2027-01-01','2027-01-03') returning id into uk;
  insert into public.championship_categories(edition_id,title,format) values(au,'Junior','individual') returning id into cat;
  insert into public.championship_stages(edition_id,category_id,title,kind,stage_no)
    values(au,cat,'Qualifiers','qualifier',1) returning id into qual;
  insert into public.championship_stages(edition_id,category_id,title,kind,stage_no)
    values(au,cat,'Final','final',2) returning id into final;
  insert into public.championship_meetings(edition_id,category_id,stage_id,event_id)
    values(au,cat,qual,'66200000-0000-4000-8000-000000000011') returning id into a;
  insert into public.championship_meetings(edition_id,category_id,stage_id,event_id)
    values(au,cat,qual,'66200000-0000-4000-8000-000000000012') returning id into b;
  insert into public.championship_meetings(edition_id,category_id,stage_id,event_id)
    values(au,cat,final,'66200000-0000-4000-8000-000000000013') returning id into c;
  begin
    perform public.add_championship_route(au,cat,qual,'Invalid return','position',1,'https://example.org/synthetic-rules',array[c]);
    raise exception 'A circular stage route was accepted';
  exception when raise_exception then if sqlerrm not like 'Qualification must lead%' then raise; end if; end;
  route:=public.add_championship_route(au,cat,final,'Two qualifier totals','aggregate',2,'https://example.org/synthetic-rules',array[a,b]);
  insert into public.championship_entries(edition_id,category_id,entry_code) values(au,cat,'J-A') returning id into ea;
  insert into public.championship_entries(edition_id,category_id,entry_code) values(au,cat,'J-B') returning id into eb;
  insert into public.championship_entries(edition_id,category_id,entry_code) values(au,cat,'J-C') returning id into ec;
  insert into public.championship_entry_members(edition_id,category_id,entry_id,rider_label)
    values(au,cat,ea,'Private synthetic rider');
  insert into public.championship_draws(edition_id,category_id,meeting_id,entry_id,riding_number)
    values(au,cat,a,ea,1),(au,cat,a,eb,2),(au,cat,a,ec,3),(au,cat,b,ea,2),(au,cat,b,eb,3),(au,cat,b,ec,1);
  perform public.set_championship_status(au,'published',1);
  report:=public.preview_championship_route(route);
  if (report->>'pending')::int<>2 then raise exception 'Missing official results were ignored'; end if;
  input:=jsonb_build_array(
    jsonb_build_object('entry_id',ea,'finishing_position',1,'points',20.125,'outcome','finished'),
    jsonb_build_object('entry_id',eb,'finishing_position',2,'points',18,'outcome','finished'),
    jsonb_build_object('entry_id',ec,'finishing_position',2,'points',18,'outcome','finished'));
  revision_id:=public.publish_championship_result(a,0,'66200000-0000-4000-8000-000000000021',input);
  again:=public.publish_championship_result(a,0,'66200000-0000-4000-8000-000000000021',input);
  if again<>revision_id then raise exception 'Publication was not idempotent'; end if;
  perform public.publish_championship_result(b,0,'66200000-0000-4000-8000-000000000022',input);
  report:=public.preview_championship_route(route);
  if (report->>'pending')::int<>0 or
    (select count(*) from jsonb_array_elements(report->'candidates') x where x->>'decision'='boundary_tie')<>2 or
    (report->'candidates'->0->>'value')::numeric<>40.25 then raise exception 'Aggregate or boundary tie was computed incorrectly'; end if;
  if public.confirm_championship_route(route,array[ea,eb],report->'sources','Synthetic official run-off decision')<>2 then
    raise exception 'Confirmation did not insert two entries';
  end if;
  if public.confirm_championship_route(route,array[ea,eb],report->'sources','Same test retry')<>0 then raise exception 'Repeated confirmation was not idempotent'; end if;
  if exists(select from public.championship_draws where meeting_id=c) then raise exception 'Qualification allocated riding numbers'; end if;
  begin
    perform public.publish_championship_result(a,1,'66200000-0000-4000-8000-000000000024',input,'Changed source',false);
    raise exception 'Correction silently changed a confirmed route';
  exception when raise_exception then if sqlerrm not like 'Downstream decisions%' then raise; end if; end;
  if (select count(*) from public.championship_affected_stages(a))<>1 then raise exception 'No affected-stage preview'; end if;
  perform public.publish_championship_result(a,1,'66200000-0000-4000-8000-000000000025',input,'Explicit reconciliation',true);
  begin
    perform public.publish_championship_result(a,1,'66200000-0000-4000-8000-000000000026',input,'Stale revision',true);
    raise exception 'Stale publication was accepted';
  exception when raise_exception then if sqlerrm not like 'The result changed%' then raise; end if; end;
  run:=public.duplicate_championship_structure(au,'Synthetic copy','2028','2028-01-01','2028-01-04');
  if (select count(*) from public.championship_stages where edition_id=run)<>2 or
    exists(select from public.championship_entries where edition_id=run) or exists(select from public.championship_meetings where edition_id=run)
    then raise exception 'Template did not preserve the correct boundaries'; end if;
  perform set_config('test.championship_au',au::text,true);
  perform set_config('test.championship_uk',uk::text,true);
end;
$$;
select set_config('request.jwt.claim.sub','66200000-0000-4000-8000-000000000002',true);
do $$
declare au uuid:=current_setting('test.championship_au')::uuid;
        uk uuid:=current_setting('test.championship_uk')::uuid;
begin
  if public.championship_permissions(au)<>array['manage_championships']::text[] or
    cardinality(public.championship_permissions(uk))<>0 or
    exists(select from public.championship_editions where id=uk) or
    exists(select from public.championship_entry_members where edition_id=au) then
    raise exception 'Country scope or entry privacy check failed';
  end if;
  insert into public.championship_follows(edition_id,notify) values(au,true);
end;
$$;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
do $$
begin
  if (select count(*) from public.championship_editions where organiser='Fixture QA')<>1 then raise exception 'A championship draft escaped RLS'; end if;
  if has_table_privilege('public.championship_entry_members','select') then raise exception 'Guest role can read private roster'; end if;
end;
$$;
reset role;
do $$
declare au uuid:=current_setting('test.championship_au')::uuid;
begin
  if (select count(*) from public.championship_notifications where edition_id=au and kind='result')<>2 or
    (select count(*) from public.championship_notifications where edition_id=au and kind='qualification')<>1 then
    raise exception 'Notification claims were not deduplicated';
  end if;
  if not exists(select from public.club_events where id='66200000-0000-4000-8000-000000000014' and title='Synthetic unrelated old fixture') then
    raise exception 'Unrelated fixture was modified';
  end if;
end;
$$;
select 'championship scope, scoring, freshness, qualification, privacy and notification checks passed' as result;
rollback;
