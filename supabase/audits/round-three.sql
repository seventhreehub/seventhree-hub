-- Isolated Phase 3. No durable changes or push delivery.
begin;
set local plpgsql.check_asserts=on;
do $test$
declare
  operator_id uuid;
  linked uuid;
  doc uuid;
  post uuid;
  bad text;
begin
  select id into strict operator_id from public.profiles where full_name='Morgan Ellis';
  select m.event_id into strict linked from public.championship_meetings m
    join public.championship_editions c on c.id=m.edition_id
    where c.status='published' and m.status='scheduled' limit 1;
  assert not exists(select from public.admin_grants where revoked_at is null and permission like '%championship%');
  assert exists(select from public.audit_logs where action='retire_championship_grant');
  perform set_config('request.jwt.claim.sub',operator_id::text,true);
  set local role authenticated;
  assert public.is_app_admin();
  begin
    update public.club_events set venue='Synthetic venue change' where id=linked;
    raise exception 'Linked schedule was editable';
  exception when insufficient_privilege then
    if sqlerrm not like 'Contact SevenThree Hub%' then raise; end if;
  end;
  update public.club_events set is_live=not coalesce(is_live,false) where id=linked;
  assert found;
  begin
    insert into public.championship_series(name,organiser) values('Forbidden','Synthetic');
    raise exception 'App series insert accepted';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.competition_teams(name,kind) values('Forbidden','regional');
    raise exception 'App team insert accepted';
  exception when insufficient_privilege then null; end;
  insert into public.regulation_documents(title,issuer,category,version)
    values('Synthetic empty draft','Synthetic source','rules','1') returning id into doc;
  begin
    update public.regulation_documents set status='current',verified_on=current_date where id=doc;
    raise exception 'Source missing';
  exception when check_violation then null; end;
  begin
    update public.regulation_documents set status='current',source_url='https://example.org/guide' where id=doc;
    raise exception 'Verification missing';
  exception when check_violation then null; end;
  begin
    update public.regulation_documents set source_url='http://example.org/rules' where id=doc;
    raise exception 'Insecure regulation accepted';
  exception when check_violation then null; end;
  begin
    update public.regulation_documents set pdf_path=operator_id::text||'/'||gen_random_uuid()::text||'.pdf' where id=doc;
    raise exception 'Missing PDF accepted';
  exception when raise_exception then if sqlerrm not like 'Upload a PDF%' then raise; end if; end;
  update public.regulation_documents set source_url='https://example.org/rules',verified_on=current_date,status='current' where id=doc;
  assert found;
  insert into public.featured_posts(title,category,format,source_url,article)
    values('Synthetic article','news','article','http://example.org/report',
    '[{"type":"link","text":"Report","url":"http://example.org/article"}]') returning id into post;
  begin
    update public.featured_posts set format='youtube',source_url='http://www.youtube.com/watch?v=abcdefghijk' where id=post;
    raise exception 'Insecure video accepted';
  exception when check_violation then null; end;
  foreach bad in array array['file:///a','data:text/plain,x','javascript:x','http://a..org',
    'https://a.internal','http://a.org/%zz','http://name:pass@a.org','https://127.0.0.1','http://a.org:80']
  loop
    assert not public.is_ordinary_website_url(bad),bad;
  end loop;
  begin
    update public.featured_posts set article='[{"type":"link","text":"Read","url":"javascript:x"}]' where id=post;
    raise exception 'Bad article URL accepted';
  exception when raise_exception then if sqlerrm<>'Invalid article block' then raise; end if; end;
end;
$test$;
select 'Round 3 central permissions, live transition, regulation sources and link checks passed' as result;
rollback;
