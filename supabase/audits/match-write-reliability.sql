-- Use only within a rollback transaction on the isolated test project.
create function pg_temp.scoring_user(id uuid) returns void language plpgsql as $$
begin
 perform set_config('request.jwt.claim.sub',id::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',id,'session_id',id)::text,true);
end $$;
do $$
declare
 host uuid; fixture uuid:=gen_random_uuid(); manager uuid:=gen_random_uuid();
 first_scorer uuid:=gen_random_uuid(); second_scorer uuid:=gen_random_uuid();
 outsider uuid:=gen_random_uuid(); member uuid; receipt uuid:=gen_random_uuid();
 automatic_fixture uuid:=gen_random_uuid(); league uuid; season uuid;
 north_fixture uuid:=gen_random_uuid(); north_season uuid; north_league uuid;
 north_ids uuid[]:=array(select gen_random_uuid() from generate_series(1,9));
 teams uuid[]:=array[gen_random_uuid(),gen_random_uuid()]; output_score jsonb;
 result jsonb; rows_changed int;
 legacy_urls text[]:=array['https://example.invalid/synthetic-score.jpg'];
begin
 select id into strict host from public.clubs where name='QA Alder Vale CSC';
 update app_private.admission set mode='invited' where not juniors;
 foreach member in array array[manager,first_scorer,second_scorer,outsider] loop
  insert into app_private.invites values(sha256(convert_to(member::text||'@example.invalid','UTF8')),now()+interval '10 minutes',null);
  insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data)
  values(member,member::text||'@example.invalid',now(),'{"age_band":"adult","terms_accepted":true}');
  insert into auth.sessions(id,user_id) values(member,member);
  insert into public.profiles(id,email,full_name,base_roles) values(member,member::text||'@example.invalid','Synthetic score editor','{spectator}') on conflict do nothing;
 end loop;
 update app_private.admission set mode='closed';
 insert into public.user_roles(user_id,club_id,roles,status) values(manager,host,'{club_secretary}','approved');
 insert into public.club_events(id,club_id,event_type,title,event_date,event_timestamp,event_timezone,created_by,scorekeeper_ids,scoresheet_urls)
 values(fixture,host,'match','Synthetic race scoring','Mon 20 May 2024 • 13:00','2024-05-20 12:00Z','Europe/London',manager,array[first_scorer,second_scorer],legacy_urls);

 perform pg_temp.scoring_user(outsider);
 set local role authenticated;
 begin
  perform public.save_match_score(fixture,0,0,gen_random_uuid(),true,'team','5–4','[]',null);
  raise exception 'Outsider scored';
 exception when insufficient_privilege then null; end;
 reset role;
 perform pg_temp.scoring_user(first_scorer);
 set local role authenticated;
 begin
  update public.club_events set result_summary='999' where id=fixture;
  raise exception 'Direct update bypassed versioned scoring';
 exception when insufficient_privilege then null; end;
 result:=public.save_match_score(fixture,0,0,receipt,true,'team','5–4','[]',null);
 assert (result->>'revision')::int=1 and not (result->>'published')::boolean;
 result:=public.save_match_score(fixture,0,0,receipt,true,'team','5–4','[]',null);
 assert (result->>'revision')::int=1 and (result->>'replayed')::boolean;
 begin
  perform public.save_match_score(fixture,0,0,receipt,true,'team','18–16','[]',null);
  raise exception 'Receipt accepted a different payload';
 exception when invalid_parameter_value then null; end;
 reset role;
 assert not exists(select from public.match_result_publications where event_id=fixture);

 -- Independent authorised scorers started from the same revision.
 perform pg_temp.scoring_user(second_scorer);
 set local role authenticated;
 begin
  perform public.save_match_score(fixture,0,0,gen_random_uuid(),true,'team','8–7','[]',null);
  raise exception 'A stale scorer overwrote the first save';
 exception when serialization_failure then null; end;
 begin
  perform public.save_match_score(fixture,1,0,gen_random_uuid(),true,'individual',null,'[{"rider":" A ","points":3},{"rider":"a","points":2}]',null);
  raise exception 'Duplicate rider accepted';
 exception when invalid_parameter_value then null; end;
 result:=public.save_match_score(fixture,1,0,gen_random_uuid(),false,'team','51–39','[]',null);
 assert (result->>'published')::boolean and (result->>'revision')::int=2;
 begin
  perform public.save_match_score(fixture,2,0,gen_random_uuid(),true,'team','51–39','[]',null,'Synthetic reopen');
  raise exception 'Scorekeeper reopened a final result';
 exception when insufficient_privilege then null; end;
 reset role;

 perform pg_temp.scoring_user(manager);
 set local role authenticated;
 update public.club_events set title='Synthetic amended fixture',fixture_revision=1 where id=fixture and fixture_revision=0;
 get diagnostics rows_changed = row_count;
 assert rows_changed=1;
 update public.club_events set title='Stale fixture edit',fixture_revision=1 where id=fixture and fixture_revision=0;
 get diagnostics rows_changed = row_count;
 assert rows_changed=0;
 begin
  perform public.save_match_score(fixture,2,0,gen_random_uuid(),false,'team','51–40','[]',null,'Synthetic correction');
  raise exception 'Previous fixture revision accepted';
 exception when serialization_failure then null; end;
 begin
  perform public.save_match_score(fixture,2,1,gen_random_uuid(),false,'team','51–40','[]',null);
  raise exception 'Correction accepted without reason';
 exception when invalid_parameter_value then null; end;
 result:=public.save_match_score(fixture,2,1,gen_random_uuid(),false,'team','51–40','[]',null,'Synthetic correction');
 assert (result->>'revision')::int=3 and not (result->>'published')::boolean;
 result:=public.save_match_score(fixture,3,1,gen_random_uuid(),true,'team','51–40','[]',null,'Synthetic reopening');
 assert (result->>'revision')::int=4;
 begin
  delete from public.club_events where id=fixture;
  raise exception 'A published/reopened fixture was deleted';
 exception when insufficient_privilege then null; end;
 reset role;

 assert (select count(*) from app_private.match_result_history where event_id=fixture)=3;
 assert (select count(*) from public.match_result_publications where event_id=fixture)=1;
 assert (select scoresheet_urls=legacy_urls and result_summary='51–40' and title='Synthetic amended fixture' from public.club_events where id=fixture);

 -- An automatic round still publishes and replaces team contributions through its own RPC.
 select id into strict league from public.leagues where name='Northern Fours';
 insert into public.standings_seasons(league_id,season_year,format,automatic)
 values(league,2092,'northern_fours',true) returning id into season;
 insert into public.standings_teams(id,season_id,name) values(teams[1],season,'Synthetic team A'),(teams[2],season,'Synthetic team B');
 perform set_config('request.jwt.claim.sub','',true);
 perform set_config('request.jwt.claims','{}',true);
 insert into public.club_events(id,club_id,event_type,title,competition,event_date,event_timestamp,event_timezone,created_by,scorekeeper_ids)
 values(automatic_fixture,host,'match','Synthetic Fours race','Northern Fours',to_char(date '2092-03-01','Dy FMDD Mon YYYY')||' • 12:00','2092-03-01 12:00Z','Europe/London',manager,array[second_scorer]);
 insert into public.standings_rounds(event_id,season_id,round_number,section,team_ids)
 values(automatic_fixture,season,1,'fours',teams);
 perform pg_temp.scoring_user(second_scorer);
 set local role authenticated;
 perform public.save_match_score(automatic_fixture,0,0,gen_random_uuid(),true,'team','14–10','[]',null);
 begin
  perform public.save_match_score(automatic_fixture,1,0,gen_random_uuid(),false,'team','14–10','[]',null);
  raise exception 'Free-text score bypassed automatic publication';
 exception when insufficient_privilege then null; end;
 output_score:=jsonb_build_array(jsonb_build_object('team_id',teams[1],'status','raced','race_points',14,'finish_order',1),
   jsonb_build_object('team_id',teams[2],'status','raced','race_points',10,'finish_order',2));
 assert public.publish_standings_result(automatic_fixture,0,output_score,null)=1;
 assert public.publish_standings_result(automatic_fixture,0,output_score,null)=1;
 perform public.save_match_score(automatic_fixture,2,0,gen_random_uuid(),false,'team',
   (select result_summary from public.club_events where id=automatic_fixture),'[]','Synthetic report');
 reset role;
 assert (select score_revision=3 and not is_live and match_report='Synthetic report' from public.club_events where id=automatic_fixture);
 assert (select r.revision=1 and jsonb_array_length(r.result)=2 from public.standings_rounds r where r.event_id=automatic_fixture);
 assert (select count(*) from public.match_result_publications where event_id=automatic_fixture)=1;
 assert (select (r.result->0->>'league_points')::numeric=2 and (r.result->1->>'league_points')::numeric=1
  from public.standings_rounds r where r.event_id=automatic_fixture);
 -- Verified North & Scotland later-round format averages a two-team tie.
 select id into strict north_league from public.leagues where name='North & Scotland League';
 insert into public.standings_seasons(league_id,season_year,format,automatic,group_a_size,division_one_size)
 values(north_league,2092,'north_scotland',true,4,4) returning id into north_season;
 insert into public.standings_teams(id,season_id,name)
 select north_ids[i],north_season,'Synthetic division team '||i from generate_series(1,9) i;
 perform set_config('request.jwt.claim.sub','',true);
 perform set_config('request.jwt.claims','{}',true);
 insert into public.club_events(id,club_id,event_type,title,competition,event_date,event_timestamp,event_timezone,created_by,scorekeeper_ids)
 values(north_fixture,host,'match','Synthetic North qualification','North & Scotland League',
  to_char(date '2092-03-01','Dy FMDD Mon YYYY')||' • 12:00','2092-03-01 12:00Z','Europe/London',manager,array[second_scorer]);
 insert into public.standings_rounds(event_id,season_id,round_number,section,team_ids)
 values(north_fixture,north_season,2,'division_one',north_ids[1:4]);
 perform pg_temp.scoring_user(second_scorer);
 set local role authenticated;
 output_score:=public.preview_standings_result(north_fixture,(select jsonb_agg(jsonb_build_object(
   'team_id',north_ids[i],'status','raced','race_points',case when i<3 then 14 else 13-i end))
   from generate_series(1,4) i));
 assert (output_score->0->>'league_points')::numeric=8.5 and (output_score->1->>'league_points')::numeric=8.5
  and (output_score->2->>'league_points')::numeric=7;
 reset role;
 -- An offline replay must still pass the current fixture delegation.
 perform pg_temp.scoring_user(manager);
 set local role authenticated;
 update public.club_events set scorekeeper_ids=array[second_scorer],fixture_revision=2 where id=fixture and fixture_revision=1;
 reset role;
 perform pg_temp.scoring_user(first_scorer);
 set local role authenticated;
 assert public.account_access()->>'band'='adult';
 assert not public.can_edit_fixture_report_links(fixture);
 begin
  perform public.save_match_score(fixture,0,0,receipt,true,'team','5–4','[]',null);
  raise exception 'Removed scorekeeper replayed a saved score';
 exception when insufficient_privilege then null; end;
 reset role;
 delete from auth.sessions where id=first_scorer;
 perform pg_temp.scoring_user(first_scorer);
 set local role authenticated;
 assert public.account_access()->>'band'<>'adult';
 begin
  perform public.save_match_score(fixture,0,0,receipt,true,'team','5–4','[]',null);
  raise exception 'Revoked session replayed a saved score';
 exception when insufficient_privilege then null; end;
 reset role;
end $$;
select 'versioned fixture writes, independent scorers, retries, publication, correction, reopening, legacy records, Northern Fours, North & Scotland, removed scorekeepers and revoked sessions passed' as result;
