-- Run only after the candidate migration, in an assertion-enabled rollback transaction.
create function pg_temp.case_user(id uuid) returns void language plpgsql as $$
begin
 perform set_config('request.jwt.claim.sub',id::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',id,'session_id',id)::text,true);
end $$;

do $$
declare
 submitter uuid:=gen_random_uuid(); subject uuid:=gen_random_uuid(); local_official uuid:=gen_random_uuid();
 away_official uuid:=gen_random_uuid(); moderator uuid:=gen_random_uuid();
 admin uuid:=gen_random_uuid(); safeguard uuid:=gen_random_uuid(); actor uuid;
 club uuid; away uuid; channel uuid; thread uuid:=gen_random_uuid(); post uuid:=gen_random_uuid();
 photo uuid:=gen_random_uuid(); fixture uuid:=gen_random_uuid(); official uuid:=gen_random_uuid();
 report uuid; safety uuid; photo_case uuid; official_case uuid; outside_case uuid;
 listing uuid:=gen_random_uuid();
begin
 select id into strict club from public.clubs where name='QA Alder Vale CSC';
 select id into strict away from public.clubs where name='QA Birchbridge CSC';
 select id into strict channel from public.discussion_channels where club_id=club and scope='club' limit 1;
 update app_private.admission set mode='invited',photos=true where not juniors;
 foreach actor in array array[submitter,subject,local_official,away_official,moderator,admin,safeguard] loop
  insert into app_private.invites values(sha256(convert_to(actor::text||'@example.invalid','UTF8')),now()+interval '10 minutes',null);
  insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values(actor,actor::text||'@example.invalid',now(),'{"age_band":"adult","terms_accepted":true}');
  insert into auth.sessions(id,user_id) values(actor,actor);
  insert into public.profiles(id,email,full_name,base_roles) values(actor,actor::text||'@example.invalid','Synthetic moderation',
   case when actor=admin then '{admin}'::public.user_role[] else '{spectator}'::public.user_role[] end)
  on conflict(id) do update set base_roles=excluded.base_roles;
 end loop;
 update app_private.admission set mode='closed';
 insert into public.user_roles(user_id,club_id,roles,status) values
  (submitter,club,'{rider}','approved'),(subject,club,'{rider}','approved'),
  (local_official,club,'{club_secretary}','approved'),(away_official,away,'{club_secretary}','approved');
 insert into public.admin_grants(user_id,permission,scope_type,granted_by) values(moderator,'moderate_content','global',admin);
 insert into public.discussion_threads(id,channel_id,author_id,title) values(thread,channel,subject,'Synthetic report subject');
 insert into public.discussion_posts(id,thread_id,author_id,body) values(post,thread,subject,'Synthetic text under review');
 insert into public.marketplace_listings(id,seller_id,title,description,price) values(listing,subject,'Synthetic listing','Fixture','£2');
 insert into app_private.media(id,owner_id,kind,subject,status,upload_ready) values(photo,subject,'reply',post,'approved',true);
 insert into storage.objects(bucket_id,name) values('reviewed-photos',subject::text||'/'||photo::text||'.jpg');
 insert into public.club_events(id,club_id,event_type,title,event_date,event_timestamp,event_timezone,is_live,result_summary)
 values(fixture,club,'match','Synthetic official photo case','Mon 20 May 2024 • 13:00','2024-05-20 12:00Z','Europe/London',false,'50–40');
 insert into public.match_result_publications(event_id) values(fixture);
 insert into app_private.fixture_attachments(id,fixture_id,uploaded_by,state,upload_ready) values(official,fixture,subject,'published',true);
 insert into storage.objects(bucket_id,name) values('official-fixture-photos',fixture::text||'/'||official::text||'.jpg');

 perform pg_temp.case_user(submitter);
 set local role authenticated;
 assert not has_table_privilege('authenticated','public.content_reports','insert');
 assert not has_table_privilege('authenticated','public.content_reports','update');
 assert not has_table_privilege('authenticated','public.content_reports','select');
 assert not has_function_privilege('authenticated','app_private.resolve_content_report(uuid,boolean)','execute');
 begin
  insert into public.content_reports(reporter_id,content_type,content_id,reason,status)
  values(submitter,'forum_post',post,'Unsafe or inappropriate','dismissed');
  raise exception 'Direct case write bypassed review';
 exception when insufficient_privilege then null; end;
 begin
  perform public.submit_case('forum_post',gen_random_uuid(),'Unsafe or inappropriate');
  raise exception 'Forged target accepted';
 exception when insufficient_privilege then null; end;
 report:=public.submit_case('forum_post',post,'Unsafe or inappropriate');
 safety:=public.submit_case('forum_thread',thread,'Safeguarding concern');
 photo_case:=public.submit_case('community_photo',photo,'Unsafe or inappropriate');
 official_case:=public.submit_case('official_photo',official,'Unsafe or inappropriate');
 outside_case:=public.submit_case('marketplace_listing',listing,'Spam or scam');
 assert not exists(select from public.case_feed());
 assert exists(select from public.my_case_receipts() where id=report and not appealable);
 assert not exists(select from public.official_attachment_items(fixture) where id=official);
 assert not exists(select from public.media_items('reply',post) as items(id) where items.id=photo);
 reset role;

 perform pg_temp.case_user(away_official);
 set local role authenticated;
 assert not exists(select from public.case_feed());
 begin
  perform public.submit_case('forum_post',post,'Unsafe or inappropriate');
  raise exception 'Out-of-club report accepted';
 exception when insufficient_privilege then null; end;
 reset role;
 perform pg_temp.case_user(moderator);
 set local role authenticated;
 assert exists(select from public.case_feed() where id=outside_case);
 assert not exists(select from public.case_feed() where id in (report,safety,photo_case,official_case));
 begin
  perform public.review_account(subject,'banned',1,'Synthetic unauthorised ban',true);
  raise exception 'Platform moderator issued permanent ban';
 exception when raise_exception then if sqlerrm<>'Review denied' then raise; end if; end;
 reset role;
 perform pg_temp.case_user(subject);
 set local role authenticated;
 begin
  perform public.submit_case('forum_post',post,'Unsafe or inappropriate');
  raise exception 'Self report accepted';
 exception when insufficient_privilege then null; end;
 reset role;

 perform pg_temp.case_user(local_official);
 set local role authenticated;
 assert exists(select from public.case_feed() where id=report);
 assert not exists(select from public.case_feed() where id=safety);
 assert public.case_preview(report)='Synthetic text under review';
 perform public.case_decision(photo_case,'escalate','Independent safeguarding review required');
 assert not exists(select from public.case_feed() where id=photo_case);
 perform public.case_decision(report,'remove','Synthetic content restriction');
 reset role;
 perform pg_temp.case_user(submitter);
 set local role authenticated;
 assert not exists(select from public.discussion_posts where id=post);
 perform public.appeal_case(report,'Review the restriction independently');
 assert not exists(select from public.discussion_posts where id=post);
 reset role;
 perform pg_temp.case_user(local_official);
 set local role authenticated;
 begin
  perform public.case_decision(report,'overturn','Cannot decide my previous case');
  raise exception 'Prior reviewer decided own appeal';
 exception when insufficient_privilege then null; end;
 reset role;
 perform pg_temp.case_user(admin);
 set local role authenticated;
 assert not exists(select from public.case_feed() where id in (safety,photo_case));
 assert exists(select from public.case_feed() where id=report and appeal);
 perform public.case_decision(report,'overturn','Synthetic independent decision');
 perform public.case_decision(outside_case,'recuse','Synthetic conflict of interest');
 assert not exists(select from public.case_feed() where id=outside_case);
 reset role;
 insert into app_private.safeguarding_reviewers values(safeguard);
 perform pg_temp.case_user(safeguard);
 set local role authenticated;
 assert exists(select from public.case_feed() where id=photo_case and confidential);
 assert exists(select from public.case_feed() where id=outside_case and confidential);
 assert public.case_preview(safety)='Use the approved confidential review process.';
 perform public.case_decision(photo_case,'remove','Synthetic confidential restriction');
 reset role;
 assert public.case_media_access(local_official,official_case,local_official::text) is not null;
 assert public.case_media_access(away_official,official_case,away_official::text) is null;
 assert public.case_media_access(safeguard,photo_case,safeguard::text) is null;
 delete from app_private.safeguarding_reviewers where uid=safeguard;
 perform pg_temp.case_user(safeguard);
 set local role authenticated;
 assert not exists(select from public.case_feed());
 reset role;
 update public.admin_grants set revoked_at=now() where user_id=moderator;
 perform pg_temp.case_user(moderator);
 set local role authenticated;
 assert not exists(select from public.case_feed());
 reset role;
 delete from auth.sessions where id=local_official;
 perform pg_temp.case_user(local_official);
 set local role authenticated;
 assert not exists(select from public.case_feed());
 assert not exists(select from public.case_history());
 reset role;
 assert public.case_media_access(local_official,official_case,local_official::text) is null;
 perform pg_temp.case_user(admin);
 set local role authenticated;
 perform public.review_account(subject,'banned',1,'Synthetic authorised permanent ban',true);
 reset role;
 perform pg_temp.case_user(subject);
 set local role authenticated;
 assert not exists(select from public.my_case_receipts());
 assert not exists(select from public.case_feed());
 reset role;
 assert exists(select from public.discussion_posts where id=post);
 assert exists(select from app_private.fixture_attachments where id=official and state='published');
 assert exists(select from public.club_events where id=fixture and result_summary='50–40');
end $$;
select 'Moderation scope, confidentiality, valid reporting, appeals, media restrictions and revocation passed' as result;
