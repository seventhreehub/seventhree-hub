-- Run only in Phase 3. Every synthetic row and audit entry is rolled back.
begin;
insert into auth.users(id) values ('66000000-0000-4000-8000-000000000001'), ('66000000-0000-4000-8000-000000000002');
insert into public.profiles(id,full_name,base_roles) values
 ('66000000-0000-4000-8000-000000000001','Synthetic report editor',array['admin']::public.user_role[]),
 ('66000000-0000-4000-8000-000000000002','Synthetic scorekeeper',array['rider']::public.user_role[])
on conflict(id) do update set base_roles=excluded.base_roles;

insert into public.club_events(id,event_type,title,event_date,scorekeeper_ids)
values ('66000000-0000-4000-8000-000000000011','match','Synthetic report fixture','2027-03-30',
  array['66000000-0000-4000-8000-000000000002']::uuid[]);

set local role authenticated;
select set_config('request.jwt.claim.sub','66000000-0000-4000-8000-000000000001',true);
insert into public.fixture_report_links(event_id,title,publisher,url) values
 ('66000000-0000-4000-8000-000000000011','Synthetic report','Test publisher','https://example.org/article'),
 ('66000000-0000-4000-8000-000000000011','Synthetic second report','Test publisher','https://example.org/article-two');
update public.fixture_report_links set title='Edited report' where title='Synthetic second report';
do $$
begin
  begin
    insert into public.fixture_report_links(event_id,title,publisher,url)
    values ('66000000-0000-4000-8000-000000000011','Bad URL','Test','javascript:alert(1)');
    raise exception 'Accepted an invalid URL';
  exception when check_violation then null; end;
  begin
    insert into public.fixture_report_links(event_id,title,publisher,url)
    values ('66000000-0000-4000-8000-000000000011','Duplicate','Test','https://example.org/article');
    raise exception 'Accepted a duplicate reference';
  exception when unique_violation then null; end;
end;
$$;

select set_config('request.jwt.claim.sub','66000000-0000-4000-8000-000000000002',true);
do $$
begin
  if public.can_edit_fixture_report_links('66000000-0000-4000-8000-000000000011') then raise exception 'Scorekeeper received report rights'; end if;
  begin
    insert into public.fixture_report_links(event_id,title,publisher,url)
    values ('66000000-0000-4000-8000-000000000011','Forbidden','Test','https://example.org/forbidden');
    raise exception 'Allowed a scorekeeper write';
  exception when insufficient_privilege then null; end;
end;
$$;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
do $$
begin
  if (select count(*) from public.fixture_report_links where event_id='66000000-0000-4000-8000-000000000011')<>2 then
    raise exception 'Guest could not see both published links';
  end if;
end;
$$;
reset role;
do $$
begin
  if (select count(*) from public.audit_logs where entity_type='fixture_report_link'
      and details='Fixture 66000000-0000-4000-8000-000000000011')<>3 then
    raise exception 'Expected three audit rows';
  end if;
end;
$$;
select 'fixture report isolation and audit checks passed' as result;
rollback;
