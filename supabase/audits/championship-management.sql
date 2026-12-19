-- Isolated Phase 3 only. Synthetic scenarios in a transaction.
begin;
-- Use the same adult session gate as the app when admission is installed.
do $$
declare i uuid;
begin
  if to_regclass('app_private.admission') is not null then
    update app_private.admission set mode='invited' where not juniors;
    assert found, 'Junior registration must be disabled for this rehearsal';
  end if;
  foreach i in array array['66200000-0000-4000-8000-000000000001'::uuid,'66200000-0000-4000-8000-000000000002'::uuid] loop
    if to_regclass('app_private.admission') is not null then
      insert into app_private.invites values(sha256(convert_to(i::text||'@example.invalid','UTF8')),now()+interval '10 minutes',null);
    end if;
    insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data)
    values(i,i::text||'@example.invalid',now(),'{"age_band":"adult","terms_accepted":true}');
    insert into auth.sessions(id,user_id) values(i,i);
  end loop;
end $$;
create function pg_temp.championship_test_user(id uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub',coalesce(id::text,''),true);
  perform set_config('request.jwt.claims',case when id is null then '{}'::jsonb
    else jsonb_build_object('sub',id,'session_id',id) end::text,true);
end $$;
insert into public.profiles(id,full_name,base_roles) values
 ('66200000-0000-4000-8000-000000000001','Synthetic championship director',array['admin']::public.user_role[]),
 ('66200000-0000-4000-8000-000000000002','Synthetic Australian administrator',array['rider']::public.user_role[])
on conflict(id) do update set base_roles=excluded.base_roles;
do $$
begin
  begin
    insert into public.admin_grants(user_id,permission,scope_type,scope_value)
    values ('66200000-0000-4000-8000-000000000002','manage_championships','country','AU');
    raise exception 'Retired grant accepted';
  exception when check_violation then null; end;
end;
$$;
insert into public.club_events(id,event_type,title,event_date,event_timestamp,event_timezone)
select f.id,'match',f.title,to_char(f.stamp at time zone f.zone,'Dy FMDD Mon YYYY "•" HH24:MI'),f.stamp,f.zone
from (values
 ('66200000-0000-4000-8000-000000000011'::uuid,'Synthetic qualifying A','2027-01-01 02:30+00'::timestamptz,'Australia/Adelaide'),
 ('66200000-0000-4000-8000-000000000012'::uuid,'Synthetic qualifying B','2027-01-01 02:30+00'::timestamptz,'Australia/Adelaide'),
 ('66200000-0000-4000-8000-000000000013'::uuid,'Synthetic final','2027-01-02 10:00+00'::timestamptz,'Europe/London'),
 ('66200000-0000-4000-8000-000000000014'::uuid,'Synthetic unrelated old fixture','2026-01-02 10:00+00'::timestamptz,'Europe/London')
) f(id,title,stamp,zone);

do $$
begin
  if to_regclass('app_private.admission') is not null then
    delete from auth.sessions where id='66200000-0000-4000-8000-000000000001';
    begin
      perform competition_private.begin_championship_work('66200000-0000-4000-8000-000000000001','Synthetic signed-out operator');
      raise exception 'A signed-out central operator was authorised';
    exception when insufficient_privilege then null; end;
    insert into auth.sessions(id,user_id) values ('66200000-0000-4000-8000-000000000001','66200000-0000-4000-8000-000000000001');
  end if;
end $$;
select competition_private.begin_championship_work('66200000-0000-4000-8000-000000000001','Synthetic operator checks');
set local role authenticated;
select pg_temp.championship_test_user('66200000-0000-4000-8000-000000000001');
do $$
declare au uuid; uk uuid; cat uuid; qual uuid; final uuid; a uuid; b uuid; c uuid;
        ea uuid; eb uuid; ec uuid; route uuid; report jsonb; revision_id uuid; again uuid; run uuid;
        input jsonb; t1 uuid; t2 uuid; reserve_id uuid; runoff uuid;
begin
  insert into public.championship_editions(name,season,organiser,country_code,region,starts_on,ends_on)
    values('Synthetic SA State Championship','2026/27','Fixture QA','AU','South Australia','2026-12-31','2027-01-03') returning id into au;
  insert into public.championship_editions(name,season,organiser,country_code,starts_on,ends_on)
    values('Synthetic UK Championship','2027','Fixture QA','GB','2027-01-01','2027-01-03') returning id into uk;
  insert into public.competition_teams(name,kind,edition_id) values('Synthetic Jets','temporary',uk) returning id into t1;
  insert into public.competition_teams(name,kind,edition_id) values('Synthetic Lions','temporary',uk) returning id into t2;
  insert into public.championship_categories(edition_id,title,format) values(uk,'Open','team') returning id into cat;
  insert into public.championship_entries(edition_id,category_id,entry_code,team_id) values(uk,cat,'A',t1),(uk,cat,'B',t2);
  if (select count(distinct team_id) from public.championship_entries where category_id=cat)<>2 then raise exception 'Merged teams'; end if;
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
  runoff:=public.add_championship_route(au,cat,final,'Position test','run_off',1,'https://example.org/synthetic-rules',array[a]);
  route:=public.add_championship_route(au,cat,final,'Two qualifier totals','aggregate',2,'https://example.org/synthetic-rules',array[a,b]);
  insert into public.championship_entries(edition_id,category_id,entry_code) values(au,cat,'J-A') returning id into ea;
  insert into public.championship_entries(edition_id,category_id,entry_code) values(au,cat,'J-B') returning id into eb;
  insert into public.championship_entries(edition_id,category_id,entry_code) values(au,cat,'J-C') returning id into ec;
  insert into public.championship_entry_members(edition_id,category_id,entry_id,rider_label)
    values(au,cat,ea,'Private synthetic rider');
  insert into public.championship_draws(edition_id,category_id,meeting_id,entry_id,riding_number)
    values(au,cat,a,ea,1),(au,cat,a,eb,2),(au,cat,a,ec,3),(au,cat,b,ea,2),(au,cat,b,eb,3),(au,cat,b,ec,1);
  perform public.set_championship_status(au,'published',1);
  begin
    update public.championship_stages set title='Forbidden' where id=qual;
    raise exception 'Published stages mutable';
  exception when raise_exception then if sqlerrm<>'Published stage structures are locked' then raise; end if; end;
  insert into public.championship_entries(edition_id,category_id,entry_code,status)
    values(au,cat,'J-D','reserve') returning id into reserve_id;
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
  if public.preview_championship_route(runoff)->'candidates'->0->>'entry_id' is distinct from ea::text
    then raise exception 'Run-off position incorrect'; end if;
  update public.championship_entries set status='reserve' where id=eb;
  update public.championship_entries set status='withdrawn' where id=ec;
  if exists(select from jsonb_array_elements(public.preview_championship_route(route)->'candidates') x
    where (x->>'entry_id')::uuid in (eb,ec,reserve_id)) then raise exception 'Unavailable entry in ranking'; end if;
  update public.championship_entries set status='entered' where id in (eb,ec);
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
  insert into public.championship_draws(edition_id,category_id,meeting_id,entry_id,riding_number)
    values(au,cat,c,eb,1),(au,cat,c,ea,2);
  perform public.publish_championship_result(c,0,gen_random_uuid(),input - 2);
  begin
    update public.championship_draws set riding_number=9 where meeting_id=c and entry_id=ea;
    raise exception 'History was rewritten';
  exception when raise_exception then if sqlerrm not like 'An official result already%' then raise; end if; end;
  insert into public.championship_follows(edition_id,notify) values(au,true);
  perform public.set_championship_status(au,'completed',(select revision from public.championship_editions where id=au));
  run:=public.duplicate_championship_structure(au,'Synthetic copy','2028','2028-01-01','2028-01-04');
  if (select count(*) from public.championship_stages where edition_id=run)<>2 or
    exists(select from public.championship_entries where edition_id=run) or exists(select from public.championship_meetings where edition_id=run)
    then raise exception 'Template did not preserve the correct boundaries'; end if;
  perform set_config('test.championship_au',au::text,true);
  perform set_config('test.championship_uk',uk::text,true);
end;
$$;
select set_config('sth.championship_operator','',true);
do $$
declare au uuid:=current_setting('test.championship_au')::uuid;
begin
  if not public.is_app_admin() or cardinality(public.championship_permissions(au))<>0
    or has_function_privilege('competition_private.begin_championship_work(uuid,text)','execute')
    or exists(select from public.championship_editions where status='draft') then raise exception 'Mobile admin boundary failed'; end if;
  begin
    insert into public.championship_editions(name,season,organiser,starts_on,ends_on)
      values('Denied','2027','Fixture QA','2027-01-01','2027-01-02');
    raise exception 'Global app user created championship';
  exception when insufficient_privilege then null; end;
  begin
    perform public.set_championship_status(au,'published',1);
    raise exception 'Global app user reached status workflow';
  exception when insufficient_privilege then null; end;
  begin
    perform public.publish_championship_result((select id from public.championship_meetings where edition_id=au limit 1),0,gen_random_uuid(),'[]');
    raise exception 'Global app user reached result workflow';
  exception when insufficient_privilege then null; end;
end;
$$;
select pg_temp.championship_test_user('66200000-0000-4000-8000-000000000002');
do $$
declare au uuid:=current_setting('test.championship_au')::uuid;
        uk uuid:=current_setting('test.championship_uk')::uuid;
begin
  if cardinality(public.championship_permissions(au))<>0 or
    cardinality(public.championship_permissions(uk))<>0 or
    exists(select from public.championship_editions where id=uk) or
    exists(select from public.championship_entry_members where edition_id=au) then
    raise exception 'Country scope or entry privacy check failed';
  end if;

end;
$$;
set local role anon;
select pg_temp.championship_test_user(null);
do $$
begin
  if (select count(*) from public.championship_editions where organiser='Fixture QA')<>1 then raise exception 'A championship draft escaped RLS'; end if;
  if (select count(*) from public.championship_result_rows where edition_id=current_setting('test.championship_au')::uuid)<>11
    then raise exception 'Published results incomplete'; end if;
  if has_table_privilege('public.championship_entry_members','select') then raise exception 'Guest role can read private roster'; end if;
end;
$$;
reset role;
do $$
declare au uuid:=current_setting('test.championship_au')::uuid;
begin
  if (select count(*) from public.championship_notifications where edition_id=au and kind='result')<>3 or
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
