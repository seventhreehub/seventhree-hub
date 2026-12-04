-- Run only on the isolated Phase 3 project with synthetic seed accounts.
-- All writes in this check are rolled back. The existing test fixture is used for follow and availability checks.

begin;
set local plpgsql.check_asserts=on;
do $audit$
declare
  host uuid;
  member uuid;
  outsider uuid;
  manager uuid;
  pending uuid;
  admin uuid;
  host_club uuid;
  open_channel uuid;
  club_channel uuid;
  fixture uuid;
  standings uuid;
  public_thread uuid := gen_random_uuid();
  restricted_thread uuid := gen_random_uuid();
  test_post uuid := gen_random_uuid();
  listing uuid := gen_random_uuid();
  comment_id uuid := gen_random_uuid();
  report uuid := gen_random_uuid();
  suggestion uuid := gen_random_uuid();
  news_id uuid := gen_random_uuid();
  announcement uuid := gen_random_uuid();
  scratch_match uuid := gen_random_uuid();
  affected integer;
begin
  assert (select count(*) from auth.users where coalesce(lower(email),'') not like '%@example.test') = 0, 'Synthetic project only';
  select id into strict host from auth.users where email='phase3-host@example.test';
  select id into strict member from auth.users where email='phase3-rider@example.test';
  select id into strict outsider from auth.users where email='phase3-away@example.test';
  select id into strict manager from auth.users where email='phase3-manager@example.test';
  select id into strict pending from auth.users where email='phase3-pending@example.test';
  select id into strict admin from auth.users where email='phase3-admin@example.test';
  select club_id into strict host_club from public.user_roles where user_id=host and roles @> array['club_secretary']::public.user_role[];
  select id into strict open_channel from public.discussion_channels where scope='national' and title='Phase 3 Test General';
  select id into strict club_channel from public.discussion_channels where scope='club' and club_id=host_club and title='Phase 3 Test Home Members';
  select id into strict fixture from public.club_events where club_id=host_club and event_type='match';
  select id into strict standings from public.league_standings where id='22806178-4af2-495f-a207-c699de7c4efe';

  perform set_config('request.jwt.claim.sub', host::text, true);
  set local role authenticated;
  insert into public.discussion_threads(id,channel_id,author_id,title)
    values(public_thread,open_channel,host,'Store audit public'),(restricted_thread,club_channel,host,'Store audit club');
  insert into public.discussion_posts(id,thread_id,author_id,body) values(test_post,restricted_thread,host,'Synthetic opening post');
  insert into public.marketplace_listings(id,seller_id,title,price,description) values(listing,host,'Store audit listing','£10','Synthetic description');
  insert into public.listing_contacts(listing_id,seller_id,contact) values(listing,host,'seller@example.test');
  -- Exercise the Storage policy using transaction-local metadata only.
  insert into storage.objects(bucket_id,name,owner_id)
    values('discussion-photos',host::text || '/' || gen_random_uuid()::text || '.jpg',host::text);
  begin
    insert into storage.objects(bucket_id,name,owner_id)
      values('discussion-photos',member::text || '/' || gen_random_uuid()::text || '.jpg',host::text);
    raise exception 'Upload metadata allowed another member folder';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into storage.objects(bucket_id,name,owner_id)
      values('discussion-photos',host::text || '/nested/' || gen_random_uuid()::text || '.jpg',host::text);
    raise exception 'Upload metadata allowed a nested folder';
  exception when insufficient_privilege then null;
  end;
  update public.marketplace_listings set is_sold=true where id=listing;
  assert exists(select 1 from public.marketplace_listings where id=listing and is_sold), 'Seller can mark listing sold';
  insert into public.club_announcements(id,club_id,author_id,title,body,target_roles)
    values(announcement,host_club,host,'Store audit announcement','Synthetic notice',array['rider']);
  reset role;

  perform set_config('request.jwt.claim.sub', member::text, true);
  set local role authenticated;
  assert exists(select 1 from public.discussion_threads where id=restricted_thread), 'Teammate sees club thread';
  insert into public.discussion_posts(thread_id,author_id,body,parent_post_id) values(restricted_thread,member,'Synthetic threaded reply',test_post);
  insert into public.thread_reactions(thread_id,user_id,reaction_type) values(public_thread,member,'fast');
  assert exists(select 1 from public.thread_reactions where thread_id=public_thread and user_id=member), 'Reaction persisted';
  assert exists(select 1 from public.listing_contacts where listing_id=listing), 'Signed-in member sees optional contact';
  insert into public.marketplace_comments(id,listing_id,author_id,body) values(comment_id,listing,member,'Synthetic question');
  assert exists(select 1 from public.marketplace_comments where id=comment_id), 'Member sees saved comment';
  insert into public.content_reports(id,reporter_id,content_type,content_id,reported_user_id,reason)
    values(report,member,'marketplace_listing',listing,host,'Synthetic moderation check');
  insert into public.user_blocks(blocker_id,blocked_id) values(member,host) on conflict do nothing;
  assert exists(select 1 from public.user_blocks where blocker_id=member and blocked_id=host), 'Block saved';
  update public.marketplace_listings set is_sold=false where id=listing;
  get diagnostics affected = row_count;
  assert affected=0, 'Only seller can edit this listing';
  insert into public.club_follows(user_id,club_id) values(member,host_club) on conflict do nothing;
  insert into public.match_follows(user_id,event_id,notify_results)
    values(member,fixture,true) on conflict (user_id,event_id) do update set notify_results=excluded.notify_results;
  assert exists(select 1 from public.club_follows where user_id=member and club_id=host_club), 'Club follow saved';
  assert exists(select 1 from public.match_follows where user_id=member and event_id=fixture and notify_results), 'Match follow and result preference saved';
  insert into public.event_availability(event_id,user_id,status) values(fixture,member,'going')
    on conflict (event_id,user_id) do update set status=excluded.status;
  assert exists(select 1 from public.event_availability where event_id=fixture and user_id=member and status='going'), 'Availability saved';
  assert exists(select 1 from public.club_announcements where id=announcement), 'Targeted member sees announcement';
  insert into public.club_announcement_dismissals(announcement_id,user_id) values(announcement,member);
  assert exists(select 1 from public.club_announcement_dismissals where announcement_id=announcement and user_id=member), 'Dismissal saved';
  delete from public.club_announcements where id=announcement;
  get diagnostics affected = row_count;
  assert affected=0, 'Teammate cannot delete a notice they did not author';
  update public.profiles set notify_events=false where id=member;
  assert exists(select 1 from public.profiles where id=member and notify_events=false), 'Own notification preference saved';
  assert not exists(select 1 from public.profiles where id=host), 'Other account profile hidden';
  reset role;

  perform set_config('request.jwt.claim.sub', outsider::text, true);
  set local role authenticated;
  assert not exists(select 1 from public.discussion_threads where id=restricted_thread), 'Club thread hidden from outsider';
  assert not exists(select 1 from public.discussion_posts where thread_id=restricted_thread), 'Club replies hidden from outsider';
  assert not exists(select 1 from public.match_follows where user_id=member and event_id=fixture), 'Match follows private';
  assert not exists(select 1 from public.user_blocks where blocker_id=member), 'Other member blocks private';
  assert not exists(select 1 from public.club_announcements where id=announcement), 'Club announcement hidden from outsider';
  reset role;

  if not exists(select 1 from public.user_roles where user_id=pending and club_id=host_club) then
    insert into public.user_roles(user_id,club_id,roles,status) values(pending,host_club,array['spectator']::public.user_role[],'pending');
  else
    update public.user_roles set status='pending' where user_id=pending and club_id=host_club;
  end if;
  perform set_config('request.jwt.claim.sub', manager::text, true);
  set local role authenticated;
  assert exists(select 1 from public.user_roles where user_id=pending and status='pending'), 'Scoped manager sees pending request';
  update public.user_roles set status='approved' where user_id=pending and club_id=host_club and status='pending';
  assert exists(select 1 from public.user_roles where user_id=pending and status='approved'), 'Scoped manager can approve request';
  update public.league_standings set league_points=-0.125 where id=standings;
  assert exists(select 1 from public.league_standings where id=standings and league_points=-0.125), 'Scoped standings supports fractions';
  reset role;
  -- The seeded manager has scoped grants. Add a club role for this case only.
  insert into public.user_roles(user_id,club_id,roles,status)
    values(manager,host_club,array['manager']::public.user_role[],'approved');
  set local role authenticated;
  delete from public.club_announcements where id=announcement;
  get diagnostics affected = row_count;
  assert affected=1, 'Approved club manager can delete a notice';
  reset role;

  perform set_config('request.jwt.claim.sub', admin::text, true);
  set local role authenticated;
  assert exists(select 1 from public.content_reports where id=report and status='open'), 'Moderator sees new report';
  update public.marketplace_listings set is_sold=false where id=listing;
  assert exists(select 1 from public.marketplace_listings where id=listing and not is_sold), 'Global admin can edit a listing';
  update public.content_reports set status='dismissed', resolved_by=admin, resolved_at=now() where id=report;
  assert exists(select 1 from public.content_reports where id=report and status='dismissed'), 'Moderator can resolve report';
  insert into public.news_posts(id,author_id,title,body,audience_type,audience_user_ids)
    values(news_id,admin,'Store audit targeted news','Synthetic audience test','users',array[member]);
  insert into public.club_events(id,club_id,event_type,title,event_date,event_timestamp,competition,created_by,participating_club_ids)
    values(scratch_match,host_club,'match','Store audit fixture',to_char(now()+interval '3 days','DD Mon YYYY'),now()+interval '3 days','Phase 3 Test League',admin,array[host_club]);
  update public.club_events set is_live=true, result_summary='12–10' where id=scratch_match;
  assert exists(select 1 from public.club_events where id=scratch_match and is_live and result_summary='12–10'), 'Fixture and live result saved';
  reset role;

  perform set_config('request.jwt.claim.sub', '', true);
  set local role anon;
  assert exists(select 1 from public.club_events where id=scratch_match), 'Guests can see public fixture';
  assert not exists(select 1 from public.user_roles), 'Guest raw rosters hidden';
  assert exists(select 1 from public.discussion_threads where id=public_thread), 'Public forum guest access';
  assert not exists(select 1 from public.discussion_threads where id=restricted_thread), 'Club threads hidden from guests';
  assert exists(select 1 from public.marketplace_listings where id=listing), 'Guest marketplace browsing';
  assert not has_table_privilege(current_user, 'public.listing_contacts', 'SELECT'), 'Guest contact access denied';
  assert not exists(select 1 from public.news_posts where id=news_id), 'Targeted news hidden from guests';
  insert into public.app_suggestions(id,message) values(suggestion,'Synthetic guest suggestion');
  reset role;

  perform set_config('request.jwt.claim.sub', member::text, true);
  set local role authenticated;
  assert exists(select 1 from public.news_posts where id=news_id), 'Targeted member sees news';
  reset role;

  perform set_config('request.jwt.claim.sub', admin::text, true);
  set local role authenticated;
  assert exists(select 1 from public.app_suggestions where id=suggestion and status='open'), 'Admin sees guest suggestion';
  update public.app_suggestions set status='dismissed',dismissed_by=admin,dismissed_at=now() where id=suggestion;
  assert exists(select 1 from public.app_suggestions where id=suggestion and status='dismissed'), 'Admin can dismiss suggestion';
  reset role;
end;
$audit$;
rollback;
select 'Staged feature checks passed and were rolled back' as result;
