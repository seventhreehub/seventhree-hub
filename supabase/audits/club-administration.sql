-- Synthetic Phase 3 only. Run inside an assertion-enabled transaction after
-- controlled admission, match reliability and the club administration migration.
create function pg_temp.club_actor(who uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub',coalesce(who::text,''),true);
  perform set_config('request.jwt.claims',case when who is null then '{}'::jsonb
    else jsonb_build_object('sub',who,'session_id',who) end::text,true);
end $$;

do $$
declare home uuid; away uuid; actor uuid; row_count_value int;
  secretary uuid:=gen_random_uuid(); away_secretary uuid:=gen_random_uuid();
  delegate uuid:=gen_random_uuid(); manager uuid:=gen_random_uuid(); admin uuid:=gen_random_uuid();
  rider uuid:=gen_random_uuid(); applicant uuid:=gen_random_uuid(); third uuid:=gen_random_uuid();
  protected uuid:=gen_random_uuid(); request uuid:=gen_random_uuid();
  alternate uuid:=gen_random_uuid(); other_request uuid:=gen_random_uuid();
  grant_id uuid:=gen_random_uuid(); notice uuid:=gen_random_uuid();
  upcoming uuid:=gen_random_uuid(); historic uuid:=gen_random_uuid(); shared uuid:=gen_random_uuid();
  start_at timestamptz:='2099-04-01 12:00 UTC'; own_request uuid;
begin
  select id into strict home from public.clubs where name='QA Alder Vale CSC';
  select id into strict away from public.clubs where name='QA Birchbridge CSC';
  update app_private.admission set mode='invited' where not juniors;
  assert found, 'Junior enrolment must stay disabled';
  foreach actor in array array[secretary,away_secretary,delegate,manager,admin,rider,applicant,third] loop
    insert into app_private.invites values(sha256(convert_to(actor::text||'@example.invalid','UTF8')),now()+interval '10 minutes',null);
    insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data)
    values(actor,actor::text||'@example.invalid',now(),'{"age_band":"adult","terms_accepted":true}');
    insert into auth.sessions(id,user_id) values(actor,actor);
    insert into public.profiles(id,full_name,base_roles)
    values(actor,case when actor=rider then 'Fictional Rowan Rider' else 'Fictional Club Team' end,
      case when actor=admin then '{admin}'::public.user_role[] else '{spectator}'::public.user_role[] end)
    on conflict(id) do update set full_name=excluded.full_name,base_roles=excluded.base_roles;
  end loop;
  update app_private.admission set mode='closed';
  insert into public.user_roles(id,user_id,club_id,status,roles) values
    (protected,secretary,home,'approved','{club_secretary}'),
    (gen_random_uuid(),away_secretary,away,'approved','{club_secretary}'),
    (gen_random_uuid(),manager,home,'approved','{manager}'),
    (alternate,rider,away,'approved','{rider}');
  insert into public.club_events(id,created_by,club_id,event_type,title,event_date,event_timestamp,event_timezone)
  values(historic,secretary,home,'training','Historic practice','Wed 1 Jan 2020 • 12:00','2020-01-01 12:00Z','Europe/London');
  insert into public.club_events(id,created_by,club_id,participating_club_ids,event_type,title,event_date,event_timestamp,event_timezone)
  values(shared,secretary,home,array[home,away],'match','Shared synthetic fixture',
    to_char(start_at at time zone 'Europe/London','Dy FMDD Mon YYYY "•" HH24:MI'),start_at,'Europe/London');

  perform pg_temp.club_actor(admin);
  set local role authenticated;
  insert into public.admin_grants(id,user_id,permission,scope_type,scope_value,granted_by)
  values(grant_id,delegate,'manage_members','club',home::text,admin);
  begin
    update public.admin_grants set permission='manage_fixtures' where id=grant_id;
    raise exception 'Grant scope was silently rewritten';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.admin_grants(user_id,permission,scope_type,scope_value,granted_by)
    values(delegate,'manage_members','club',home::text,admin);
    raise exception 'Duplicate active grant';
  exception when unique_violation then null; end;
  reset role;

  perform pg_temp.club_actor(rider);
  set local role authenticated;
  insert into public.user_roles(id,user_id,club_id,status,roles) values(request,rider,home,'pending','{rider}');
  begin
    insert into public.user_roles(user_id,club_id,status,roles) values(rider,home,'approved','{manager}');
    raise exception 'Self-elevation succeeded';
  exception when insufficient_privilege then null; end;
  reset role;

  perform pg_temp.club_actor(away_secretary);
  set local role authenticated;
  begin
    perform public.change_club_membership(request,0,'approve');
    raise exception 'An unrelated secretary approved a request';
  exception when insufficient_privilege then null; end;
  begin
    perform public.club_membership_activity(home);
    raise exception 'An unrelated secretary read history';
  exception when insufficient_privilege then null; end;
  reset role;

  perform pg_temp.club_actor(secretary);
  set local role authenticated;
  assert (select count(*)=1 from public.club_membership_queue(home,'pending','ROWAN','rider',null));
  assert (select count(*)=0 from public.club_membership_queue(home,'pending','Fictional Team','rider',null));
  begin
    update public.user_roles set status='approved' where id=request;
    raise exception 'Approval bypassed scoped workflow';
  exception when insufficient_privilege then null; end;
  perform public.change_club_membership(request,0,'approve');
  begin
    perform public.change_club_membership(request,0,'decline');
    raise exception 'Stale decline applied to approval';
  exception when serialization_failure then null; end;
  reset role;

  perform pg_temp.club_actor(delegate);
  set local role authenticated;
  perform public.change_club_membership(request,1,'roles','{rider,volunteer}');
  begin
    perform public.change_club_membership(request,2,'roles','{manager}');
    raise exception 'Membership grant conferred manager powers';
  exception when insufficient_privilege then null; end;
  begin
    perform public.change_club_membership(protected,0,'roles','{spectator}');
    raise exception 'Protected secretary role edited';
  exception when insufficient_privilege then null; end;
  begin
    perform public.change_club_membership(request,2,'remove');
    raise exception 'A delegate removed an approved rider';
  exception when insufficient_privilege then null; end;
  begin
    perform public.club_membership_queue(away,'approved');
    raise exception 'A club grant permitted cross-club browsing';
  exception when insufficient_privilege then null; end;
  reset role;

  perform pg_temp.club_actor(applicant);
  set local role authenticated;
  insert into public.user_roles(id,user_id,club_id,status,roles) values(other_request,applicant,home,'pending','{spectator}');
  reset role;
  perform pg_temp.club_actor(manager);
  set local role authenticated;
  perform public.change_club_membership(other_request,0,'decline');
  reset role;

  perform pg_temp.club_actor(third);
  set local role authenticated;
  insert into public.user_roles(user_id,club_id,status,roles) values(third,home,'pending','{spectator}');
  reset role;

  perform pg_temp.club_actor(secretary);
  set local role authenticated;
  insert into public.club_events(id,created_by,club_id,event_type,title,event_date,event_timestamp,event_timezone)
  values(upcoming,secretary,home,'training','Synthetic start',
    to_char(start_at at time zone 'Europe/London','Dy FMDD Mon YYYY "•" HH24:MI'),start_at,'Europe/London');
  insert into public.club_announcements(id,club_id,author_id,title,body,target_roles)
    values(notice,home,secretary,'Synthetic notices','Bring a fictional practice bike.',array['rider','spectator']);
  reset role;

  perform pg_temp.club_actor(rider);
  set local role authenticated;
  assert exists(select from public.club_announcements where id=notice);
  insert into public.event_availability(event_id,user_id,status) values
    (upcoming,rider,'going'),(historic,rider,'going'),(shared,rider,'going');
  reset role;

  perform pg_temp.club_actor(away_secretary);
  set local role authenticated;
  update public.club_events set title='Unauthorised',fixture_revision=1 where id=upcoming;
  get diagnostics row_count_value = row_count;
  assert row_count_value=0, 'Away secretary edited training';
  assert not exists(select from public.event_availability where event_id=upcoming and user_id=rider);
  reset role;

  perform pg_temp.club_actor(secretary);
  set local role authenticated;
  update public.club_events set title='Rescheduled synthetic training',fixture_revision=1 where id=upcoming and fixture_revision=0;
  assert found;
  begin
    update public.club_events set title='Stale training edit',fixture_revision=1 where id=upcoming;
    raise exception 'Stale training edit applied';
  exception when serialization_failure then null; end;
  assert exists(select from public.event_availability where event_id=upcoming and user_id=rider);
  perform public.change_club_membership(request,2,'remove');
  assert exists(select from public.club_membership_activity(home) where action='removed' and member_name is null);
  reset role;
  assert not exists(select from public.event_availability where event_id=upcoming and user_id=rider);
  assert (select count(*)=2 from public.event_availability where user_id=rider and event_id in (historic,shared));
  assert (select count(*)=4 from app_private.club_membership_history where membership_id=request);
  assert exists(select from app_private.club_membership_history where membership_id=other_request and action='declined');
  assert exists(select from public.audit_logs where entity_id=notice::text and action='create_announcement');
  assert exists(select from public.audit_logs where entity_id=upcoming::text and action='edit_training');

  perform pg_temp.club_actor(admin);
  set local role authenticated;
  update public.admin_grants set revoked_at=now() where id=grant_id;
  begin
    delete from public.admin_grants where id=grant_id;
    raise exception 'Revocation record deleted';
  exception when insufficient_privilege then null; end;
  reset role;

  perform pg_temp.club_actor(delegate);
  set local role authenticated;
  begin
    perform public.club_membership_activity(home);
    raise exception 'Revoked delegate could still view history';
  exception when insufficient_privilege then null; end;
  reset role;
  assert (select count(*)=2 from public.audit_logs where entity_id=grant_id::text);
  delete from auth.sessions where id=secretary;

  perform pg_temp.club_actor(secretary);
  set local role authenticated;
  begin
    perform public.club_membership_queue(home,'pending');
    raise exception 'Revoked session read the queue';
  exception when insufficient_privilege then null; end;
  reset role;

  perform pg_temp.club_actor(third);
  set local role authenticated;
  select id into strict own_request from public.user_roles where user_id=third and club_id=home;
  perform public.change_club_membership(own_request,0,'leave');
  reset role;
  assert exists(select from app_private.club_membership_history where membership_id=own_request and action='withdrawn');
end $$;
select 'Club administration, scoped history, conflict handling, grants, training, availability and auditing passed' as result;
