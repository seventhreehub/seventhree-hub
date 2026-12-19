-- Run only in a disposable database or the isolated project with synthetic accounts.
-- The transaction leaves no fixtures, results, standings or adjustments behind.
begin;
set local plpgsql.check_asserts=on;
do $audit$
declare
  admin uuid;
  scorer uuid;
  local_admin uuid;
  outsider uuid;
  host uuid;
  ns uuid;
  fours uuid;
  other uuid;
  n_season uuid;
  f_season uuid;
  other_year uuid;
  a uuid[];
  b uuid[];
  f_teams uuid[];
  fixture_ids uuid[] := array[gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),
    gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),gen_random_uuid()];
  input jsonb;
  calculated jsonb;
  revision integer;
  adjustment uuid := gen_random_uuid();
  historical_before jsonb;
begin
  assert not exists(select 1 from auth.users where coalesce(lower(email),'') not like '%@example.test'
    and not (lower(email) like 'accept-%' and exists (
      select 1 from public.profiles p where p.id=auth.users.id
      and p.full_name in ('Alex Rowan Test','Alex Rowan','Morgan Ellis','Robin Quinn','Jo Taylor','Sam Brooks','Kris Morgan')))),
    'Synthetic test environment only';
  select id into strict admin from auth.users where email='phase3-admin@example.test';
  select id into strict local_admin from auth.users where email='phase3-manager@example.test';
  select id into strict scorer from auth.users where email='phase3-host@example.test';
  select id into strict outsider from auth.users where email='phase3-away@example.test';
  select club_id into strict host from public.user_roles where user_id=scorer and roles @> array['club_secretary']::public.user_role[];
  insert into public.leagues(name,standings_group,region) values
    ('North & Scotland League','North & Scotland','North & Scotland'),
    ('Northern Fours','North & Scotland','North & Scotland'),
    ('Northern KO Cup','North & Scotland','North & Scotland') on conflict do nothing;
  select id into strict ns from public.leagues where name='North & Scotland League';
  select id into strict fours from public.leagues where name='Northern Fours';
  select id into strict other from public.leagues where name='Northern KO Cup';
  insert into public.admin_grants(user_id,permission,scope_type,scope_value,granted_by)
    values(local_admin,'manage_standings','league',ns::text,admin) on conflict do nothing;
  insert into public.club_events(id,club_id,event_type,title,event_date,event_timestamp,competition,created_by,
    result_summary,scoresheet_urls)
    values(fixture_ids[8],host,'match','Preserved fixture','1 Feb 2026','2026-02-01','Northern Fours',admin,
      'Existing official summary',array['https://example.test/protected-photo.jpg']);
  insert into public.league_standings(region_group,league_name,team_name,played,league_points,season_year)
    values('North & Scotland','Northern Fours','Preserved standing',5,4.125,2026);
  select to_jsonb(e) into historical_before from public.club_events e where id=fixture_ids[8];
  insert into public.club_events(id,club_id,event_type,title,event_date,event_timestamp,competition,created_by,scorekeeper_ids)
    select fixture_ids[i],host,'match','Automatic standings case '||i,'1 Mar 2087',
      case when i=6 then '2088-03-01'::timestamptz else '2087-03-01'::timestamptz end,
      case when i<5 or i=10 then 'North & Scotland League' when i<7 or i=9 then 'Northern Fours' else 'Northern KO Cup' end,
      admin,array[outsider]
    from generate_series(1,10) i where i<>8;

  perform set_config('request.jwt.claim.sub',admin::text,true);
  set local role authenticated;
  begin
    perform public.save_standings_season(fours,2026,true,null,null,'[]');
    raise exception '2026 should be protected';
  exception when raise_exception then
    assert sqlerrm like '2026 and earlier%', 'Historical year rejected explicitly';
  end;
  begin
    perform public.save_standings_season(other,2087,true,null,null,'[]');
    raise exception 'Unsupported competition enabled';
  exception when raise_exception then
    assert sqlerrm like 'This competition is managed manually%', 'Unverified scoring format rejected';
  end;
  n_season:=public.save_standings_season(ns,2087,true,4,4,(select jsonb_agg(jsonb_build_object(
    'name',case i when 1 then 'Sheffield A' when 2 then 'Sheffield B' else 'North '||i end,'club_id',host))
    from generate_series(1,9) i));
  f_season:=public.save_standings_season(fours,2087,true,null,null,(select jsonb_agg(jsonb_build_object('name','Fours '||i))
    from generate_series(1,6) i));
  other_year:=public.save_standings_season(fours,2088,true,null,null,(select jsonb_agg(jsonb_build_object('name','Fours '||i))
    from generate_series(1,7) i));
  select array_agg(id order by name desc) into a from public.standings_teams where season_id=n_season;
  select array_agg(id order by name) into b from public.standings_teams where season_id=f_season;
  assert a[1]<>a[2] and (select count(*) from public.standings_teams where id in (a[1],a[2]) and club_id=host)=2,
    'Multiple independent teams can belong to one club';
  perform public.configure_standings_fixture(fixture_ids[1],1,'group_a',a[1:4]);
  perform public.configure_standings_fixture(fixture_ids[2],1,'group_b',a[5:9]);
  perform public.configure_standings_fixture(fixture_ids[3],2,'division_one',a[1:4]);
  perform public.configure_standings_fixture(fixture_ids[4],2,'division_two',a[5:9]);
  perform public.configure_standings_fixture(fixture_ids[5],1,'fours',b);
  perform public.configure_standings_fixture(fixture_ids[9],2,'fours',b);
  f_teams:=b;
  perform public.configure_standings_fixture(fixture_ids[6],1,'fours',
    (select array_agg(id order by name) from public.standings_teams where season_id=other_year));
  reset role;

  perform set_config('request.jwt.claim.sub',outsider::text,true);
  set local role authenticated;
  begin
    perform public.configure_standings_fixture(fixture_ids[1],1,'group_a',a[1:4]);
    raise exception 'Scorekeeper configured standings';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.adjust_automatic_standings(n_season,a[1],1,'Scorekeeper must not adjust',adjustment);
    raise exception 'Scorekeeper adjusted standings';
  exception when insufficient_privilege then null;
  end;
  update public.club_events set result_summary='Live score',is_live=true where id=fixture_ids[1];
  assert exists(select 1 from public.club_events where id=fixture_ids[1] and is_live), 'Live score allowed';
  assert (select coalesce(sum(league_points),0) from public.automatic_league_standings where season_id=n_season)=0;
  begin
    update public.club_events set is_live=false where id=fixture_ids[1];
    raise exception 'Official result bypassed the RPC';
  exception when raise_exception then
    assert sqlerrm like 'Publish an official team result%', 'Text-only publication prevented';
  end;
  update public.club_events set result_summary='Manual result' where id=fixture_ids[7];
  assert exists(select 1 from public.club_events where id=fixture_ids[7] and result_summary='Manual result');

  input:=(select jsonb_agg(jsonb_build_object('team_id',a[i],'status',
      case i when 4 then 'withdrawn' else 'raced' end,
      'race_points',case when i<4 then 51-i end)) from generate_series(1,4) i);
  calculated:=public.preview_standings_result(fixture_ids[1],input);
  assert (calculated->0->>'league_points')::numeric=5 and (calculated->3->>'league_points')::numeric=0,
    'Uneven Round 1 groups start on the same scale; withdrawn team gets zero';
  assert (select coalesce(sum(league_points),0) from public.automatic_league_standings where season_id=n_season)=0,
    'Preview must not count';
  revision:=public.publish_standings_result(fixture_ids[1],0,input,null);
  assert revision=1 and public.publish_standings_result(fixture_ids[1],0,input,null)=1,
    'Repeated identical publication has one contribution';
  assert (select league_points from public.automatic_league_standings where id=a[1])=5;

  input:=(select jsonb_agg(jsonb_build_object('team_id',a[i],'status','raced',
      'race_points',case when i<=2 then 66 else 60-i end)) from generate_series(1,4) i);
  calculated:=public.preview_standings_result(fixture_ids[3],input);
  assert (calculated->0->>'league_points')::numeric=8.5 and (calculated->2->>'league_points')::numeric=7,
    'Division 1 teams share the top two awards and next team stays third';
  revision:=public.publish_standings_result(fixture_ids[3],0,input,null);
  input:=(select jsonb_agg(jsonb_build_object('team_id',a[i],'status','raced','race_points',70-i)) from generate_series(5,9) i);
  calculated:=public.preview_standings_result(fixture_ids[4],input);
  assert (calculated->0->>'league_points')::numeric=5 and (calculated->4->>'league_points')::numeric=1,
    'Division 2 uses remaining season places';

  input:=(select jsonb_agg(jsonb_build_object('team_id',b[i],'status',case when i=6 then 'absent' else 'raced' end,
    'race_points',case when i<6 then 70-i end)) from generate_series(1,6) i);
  calculated:=public.preview_standings_result(fixture_ids[5],input);
  assert (select array_agg((value->>'league_points')::integer order by ordinality)
    from jsonb_array_elements(calculated) with ordinality)=array[6,5,4,3,2,0], 'Fours awards use six registered entries';
  revision:=public.publish_standings_result(fixture_ids[5],0,input,null);
  input:=(select jsonb_agg(jsonb_build_object('team_id',f_teams[i],'status','raced','race_points',
    case i when 1 then 49 when 2 then 60 else 49-i end)) from generate_series(1,6) i);
  revision:=public.publish_standings_result(fixture_ids[9],0,input,null);
  assert (select league_points from public.automatic_league_standings where id=f_teams[1])=11
    and (select league_points from public.automatic_league_standings where id=f_teams[2])=11
    and (select position from public.automatic_league_standings where id=f_teams[2])=1,
    'Fours championship ties are ranked by cumulative race points';
  assert (select sum(league_points) from public.automatic_league_standings where season_id=other_year)=0,
    'Competition and season isolation';
  select array_agg(id order by team_name) into b from public.automatic_league_standings where season_id=other_year;
  input:=(select jsonb_agg(jsonb_build_object('team_id',b[i],'status','raced','race_points',
    case when i<=2 then 55 else 55-i end,'finish_order',case when i<=2 then i end)) from generate_series(1,7) i);
  calculated:=public.preview_standings_result(fixture_ids[6],input);
  assert (calculated->0->>'league_points')::numeric=7 and (calculated->1->>'league_points')::numeric=6,
    'Seven-entry Fours and an official order for tied race points';
  reset role;

  perform set_config('request.jwt.claim.sub',local_admin::text,true);
  set local role authenticated;
  begin
    perform public.adjust_automatic_standings(f_season,f_teams[1],1,'Outside own league',gen_random_uuid());
    raise exception 'Scoped standings administrator modified another league';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.configure_standings_fixture(fixture_ids[10],3,'division_two',array[a[1],a[6],a[7],a[8],a[9]]);
    raise exception 'Local admin configured a round';
  exception when insufficient_privilege then null; end;
  begin
    perform public.save_standings_season(ns,2089,false,null,null,'[]');
    raise exception 'Local admin configured a season';
  exception when insufficient_privilege then null; end;
  perform public.adjust_automatic_standings(n_season,a[1],0.125,'League recorder adjustment',adjustment);
  assert (select league_points from public.automatic_league_standings where id=a[1])=13.625,
    'Division reassignment and scoped adjustment use the accumulated team record';
  reset role;

  perform set_config('request.jwt.claim.sub',admin::text,true);
  set local role authenticated;
  begin
    update public.club_events set competition='Northern Fours' where id=fixture_ids[7];
    raise exception 'Legacy final was moved into an automatic season';
  exception when raise_exception then
    assert sqlerrm like 'Reconcile this completed match%', 'Fixture-only reclassification cannot bypass contribution recording';
  end;
  perform public.adjust_automatic_standings(n_season,a[1],0.125,'League recorder adjustment',adjustment);
  perform public.adjust_automatic_standings(n_season,a[1],0.125,'League recorder adjustment',adjustment);
  assert (select league_points from public.automatic_league_standings where id=a[1])=13.625;
  input:=(select jsonb_agg(jsonb_build_object('team_id',a[i],'status','raced','race_points',80+i))
    from generate_series(1,4) i);
  begin
    perform public.publish_standings_result(fixture_ids[3],0,input,null);
    raise exception 'A stale editor overwrote a new result';
  exception when raise_exception then
    assert sqlerrm like 'This result changed%', 'Optimistic revision check';
  end;
  revision:=public.publish_standings_result(fixture_ids[3],1,input,null);
  assert revision=2 and (select league_points from public.automatic_league_standings where id=a[1])=11.125,
    'Amendment replaces only the fixture contribution';
  revision:=public.publish_standings_result(fixture_ids[3],2,null,'Fixture cancelled');
  assert revision=3 and (select league_points from public.automatic_league_standings where id=a[1])=5.125,
    'Cancellation removes the contribution and keeps the manual adjustment';
  assert exists(select 1 from public.standings_history where event_id=fixture_ids[3] and action='reverse'
    and details->>'reason'='Fixture cancelled');
  insert into public.league_standings(region_group,league_name,team_name,league_points,season_year)
    values('North & Scotland','Northern KO Cup','Manual team',1.5,2087);
  begin
    insert into public.league_standings(region_group,league_name,team_name,league_points,season_year)
      values('North & Scotland','North & Scotland League','Bypass',1,2087);
    raise exception 'Manual insert bypassed automatic standings';
  exception when raise_exception then
    assert sqlerrm like 'Use recorded adjustments%', 'Manual write blocked for automatic season';
  end;
  reset role;
  perform set_config('request.jwt.claim.sub','',true);
  set local role anon;
  assert (select league_points from public.automatic_league_standings where id=a[1])=5.125,
    'Public standings view can read permitted columns';
  assert not has_table_privilege(current_user,'public.standings_history','SELECT');
  reset role;
  assert (select to_jsonb(e) from public.club_events e where id=fixture_ids[8])=historical_before,
    'Legacy fixture, result and photos remain byte-for-byte identical';
  assert exists(select 1 from public.league_standings where team_name='Preserved standing' and season_year=2026 and league_points=4.125);
end;
$audit$;
rollback;
select 'Automatic standings assertions passed; all test changes rolled back' as result;
