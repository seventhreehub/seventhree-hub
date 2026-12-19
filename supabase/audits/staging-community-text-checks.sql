-- Run only in the isolated Phase 3 project, after the filter migration.
-- Uses a synthetic seed account and rolls back every write. Not a media test.
begin;
set local plpgsql.check_asserts = on;
do $audit$
declare
  actor uuid;
  channel uuid;
  created_thread uuid;
  listing uuid := gen_random_uuid();
  comment_id uuid := gen_random_uuid();
  failed_thread_title text := 'Synthetic rejected first post ' || gen_random_uuid()::text;
  rejection text;
begin
  assert (select count(*) from auth.users where coalesce(lower(email), '') not like '%@example.test') = 0, 'Synthetic project only';
  select id into strict actor from auth.users where email = 'phase3-host@example.test';
  select id into strict channel from public.discussion_channels where scope='national' and title='Phase 3 Test General';
  assert not has_function_privilege('anon', 'public.create_discussion_with_first_post(uuid,text,text,text)', 'EXECUTE'),
    'Guests may not invoke the new write entry point';

  perform set_config('request.jwt.claim.sub', actor::text, true);
  set local role authenticated;

  select id into strict created_thread
  from public.create_discussion_with_first_post(channel, 'Scunthorpe grass track', 'Synthetic opening post');
  assert exists (select 1 from public.discussion_posts p
    where p.thread_id = created_thread and p.author_id = actor), 'First post is saved with its thread';

  begin
    perform public.create_discussion_with_first_post(channel, failed_thread_title, 'KILL. YOURSELF');
    raise exception 'Unsafe opening post was accepted';
  exception when check_violation then
    get stacked diagnostics rejection = constraint_name;
    assert rejection = 'community_text_safety', 'Expected the text safety check';
  end;
  assert not exists (select 1 from public.discussion_threads where title = failed_thread_title),
    'Rejected first post must not leave an empty thread';

  begin
    insert into public.discussion_threads(channel_id, author_id, title)
      values (channel, actor, 'ＦＵＣＫ');
    raise exception 'Unsafe direct thread insert was accepted';
  exception when check_violation then
    get stacked diagnostics rejection = constraint_name;
    assert rejection = 'community_text_safety', 'Expected the text safety check';
  end;

  begin
    insert into public.discussion_posts(thread_id, author_id, body)
      values (created_thread, actor, U&'sh\200Bit');
    raise exception 'Unsafe direct reply insert was accepted';
  exception when check_violation then
    get stacked diagnostics rejection = constraint_name;
    assert rejection = 'community_text_safety', 'Expected the text safety check';
  end;

  insert into public.marketplace_listings(id, seller_id, title, price, description)
    values (listing, actor, 'Class A wheels', '£20', 'Suitable for grass tracks');
  begin
    update public.marketplace_listings set description = 'go die' where id = listing;
    raise exception 'Unsafe listing edit was accepted';
  exception when check_violation then
    get stacked diagnostics rejection = constraint_name;
    assert rejection = 'community_text_safety', 'Expected the text safety check';
  end;
  assert exists (select 1 from public.marketplace_listings where id = listing
    and description = 'Suitable for grass tracks'), 'Original description survived the rejection';

  begin
    insert into public.marketplace_comments(id, listing_id, author_id, body)
      values (comment_id, listing, actor, 'go die');
    raise exception 'Unsafe listing comment was accepted';
  exception when check_violation then
    get stacked diagnostics rejection = constraint_name;
    assert rejection = 'community_text_safety', 'Expected the text safety check';
  end;
  insert into public.marketplace_comments(id, listing_id, author_id, body)
    values (comment_id, listing, actor, 'Is the freewheel included?');
  assert exists (select 1 from public.marketplace_comments where id = comment_id),
    'Ordinary listing comment was retained';
  reset role;
end
$audit$;
rollback;
