-- Run only in Phase 3 after applying the fixture timezone migration.
begin;
create temporary table fixture_test_actor as
select
  (select id from public.profiles where 'admin'=any(base_roles) limit 1) as admin_id,
  (select id from public.profiles p where not ('admin'=any(base_roles))
    and not exists(select 1 from public.admin_grants g where g.user_id=p.id and g.revoked_at is null)
    and not exists(select 1 from public.user_roles r where r.user_id=p.id
      and r.status='approved' and r.roles && array['admin','club_secretary','manager']::public.user_role[])
    limit 1) as scorekeeper_id;
grant select on fixture_test_actor to authenticated;

set local role authenticated;
select set_config('request.jwt.claim.sub',(select admin_id::text from fixture_test_actor),true) is not null;
do $$
begin
  if not public.is_app_admin() then raise exception 'Expected isolated Global Admin'; end if;
  if (select scorekeeper_id from fixture_test_actor) is null then raise exception 'Expected isolated scorekeeper candidate'; end if;
  insert into public.club_events(id,event_type,title,event_date,event_timestamp,event_timezone,created_by,scorekeeper_ids)
  values ('da960000-050a-4000-a000-000000000001','match','Timezone audit synthetic fixture',
    'Fri 1 Jan 2027 • 02:00','2026-12-31 15:30Z','Australia/Adelaide',auth.uid(),array[(select scorekeeper_id from fixture_test_actor)]);
  begin
    update public.club_events set event_date='Fri 1 Jan 2027 • 03:00' where id='da960000-050a-4000-a000-000000000001';
    raise exception 'Inconsistent wall label accepted';
  exception when raise_exception then
    if sqlerrm <> 'Fixture wall time and timestamp disagree' then raise; end if;
  end;
  begin
    update public.club_events set event_timezone='+10:30' where id='da960000-050a-4000-a000-000000000001';
    raise exception 'Numeric offset accepted as a timezone';
  exception when raise_exception then
    if sqlerrm <> 'A valid track timezone and start timestamp are required' then raise; end if;
  end;
  update public.club_events set event_timestamp='2026-12-31 16:30Z',event_date='Fri 1 Jan 2027 • 03:00'
    where id='da960000-050a-4000-a000-000000000001';
end $$;

select set_config('request.jwt.claim.sub',(select scorekeeper_id::text from fixture_test_actor),true) is not null;
do $$
begin
  update public.club_events set result_summary='Synthetic test result'
    where id='da960000-050a-4000-a000-000000000001';
  if not found then raise exception 'Delegated scorekeeper lost access'; end if;
  begin
    update public.club_events set event_timezone='Europe/Warsaw' where id='da960000-050a-4000-a000-000000000001';
    raise exception 'Scorekeeper changed the fixture timezone';
  exception when raise_exception then
    if sqlerrm <> 'Fixture details require permission in both the existing and proposed scope' then raise; end if;
  end;
end $$;
set local role anon;
do $$
begin
  if not exists(select 1 from public.club_events where id='da960000-050a-4000-a000-000000000001'
    and event_timezone='Australia/Adelaide' and event_timestamp='2026-12-31 16:30Z'::timestamptz
    and timezone_review_reason is null and result_summary='Synthetic test result') then
    raise exception 'Guest fixture projection or score update lost verified start';
  end if;
end $$;
select 'Fixture timezone regression passed' as result;
rollback;
