-- Isolated Phase 3 only. The branch test accounts and fixtures must exist.
begin;
set local plpgsql.check_asserts=on;
do $test$
declare
  delegate uuid;
  central uuid;
  fixture uuid;
  post uuid;

  empty_league uuid;
  permitted uuid:=gen_random_uuid();
  unrelated uuid:=gen_random_uuid();
begin
  select id into strict delegate from public.profiles where full_name='Robin Quinn';
  select id into strict central from public.profiles where full_name='Morgan Ellis';
  select id into strict fixture from public.club_events where title='QA Winter League Round 2';
  insert into public.club_events(id,club_id,event_type,title,event_date,event_timestamp,event_timezone,created_by)
  values (permitted,(select club_id from public.club_events where id=fixture),'match','Synthetic in scope','Mon 1 Mar 2027 • 00:00','2027-03-01 00:00+00','Europe/London',central),
         (unrelated,(select id from public.clubs where country='Australia' and name='Findon'),'match','Synthetic outside','Mon 1 Mar 2027 • 10:30','2027-03-01 00:00+00','Australia/Adelaide',central);
  perform set_config('request.jwt.claim.sub',delegate::text,true);
  set local role authenticated;
  assert not public.is_app_admin();
  assert public.has_permission('manage_standings',null,'QA Winter Test League');
  assert not public.has_permission('manage_standings',null,'Phase 3 Other League');
  assert public.has_permission('manage_fixtures',(select club_id from public.club_events where id=fixture),'QA Winter Test League');
  assert not public.has_permission('manage_fixtures',(select id from public.clubs where country='Australia' and name='Findon'),null);
  assert not exists(select from public.regulation_documents where status='draft');
  update public.club_events set title='Authorised change' where id=permitted;
  assert found;
  update public.club_events set title='Unauthorised change' where id=unrelated;
  assert not found;
  reset role;
  perform set_config('request.jwt.claim.sub',central::text,true);
  set local role authenticated;
  assert public.is_app_admin();
  insert into public.featured_posts(title,category,format) values ('Synthetic title only','interviews','article') returning id into post;
  begin
    update public.featured_posts set status='published',publish_at=now() where id=post;
    raise exception 'Incomplete publication accepted';
  exception when check_violation then null; end;
  update public.featured_posts set description='Synthetic interview',attribution='Synthetic editorial team',
    article='[{"type":"paragraph","text":"Question"}]',cover_alt='',reviewed=true,status='published',publish_at=now() where id=post;
  assert found;
  insert into public.leagues(name,region,standings_group,in_standings,created_by)
    values ('Synthetic round two','North & Scotland','North & Scotland',true,central) returning id into empty_league;
  update public.leagues set archived_at=now() where id=empty_league;
  assert found;
  update public.leagues set archived_at=null where id=empty_league;
  assert found;
  update public.featured_posts set league_id=empty_league where id=post;
  assert found;
  begin
    delete from public.leagues where id=empty_league;
    if found then raise exception 'Deletion should have been blocked'; end if;
  exception when raise_exception then
    if sqlerrm not like 'This league is referenced%' then raise; end if;
  end;
  update public.featured_posts set league_id=null where id=post;
  delete from public.leagues where id=empty_league;
  assert found;
end
$test$;
select 'Scoped editing, draft privacy, Featured validation and league lifecycle passed' as result;
rollback;
