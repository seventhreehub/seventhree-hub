-- Phase 3 only. No real accounts, storage operations or notification requests.
begin;
set local plpgsql.check_asserts=on;
do $test$
declare
  seller uuid;
  buyer uuid;
  third_party uuid;
  moderator uuid;
  item uuid:=gen_random_uuid();
  other_item uuid:=gen_random_uuid();
  message uuid:=gen_random_uuid();
  ticket uuid:=gen_random_uuid();
begin
  select id into strict seller from public.profiles where full_name='Kris Morgan';
  select id into strict buyer from public.profiles where full_name='Alex Rowan Test';
  select id into strict third_party from public.profiles where full_name='Sam Brooks';
  select id into strict moderator from public.profiles where full_name='Morgan Ellis';
  assert not exists(select from public.user_blocks where blocker_id in (buyer,seller,third_party)
    and blocked_id in (buyer,seller,third_party)),'Use unblocked test profiles';
  perform set_config('request.jwt.claim.sub',seller::text,true);
  set local role authenticated;
  insert into public.marketplace_listings(id,seller_id,title,price,description)
    values(item,seller,'Synthetic wheel','£5','Isolated moderation test');
  insert into public.listing_contacts(listing_id,seller_id,contact) values(item,seller,'Synthetic contact');
  perform set_config('request.jwt.claim.sub',buyer::text,true);
  assert exists(select from public.listing_contacts where listing_id=item);
  begin
    insert into public.marketplace_comments(listing_id,author_id,body) values(item,buyer,'Go die');
    raise exception 'Community filter did not reject test comment';
  exception when check_violation then
    if sqlerrm not like 'Please reword%' then raise; end if;
  end;
  insert into public.marketplace_comments(id,listing_id,author_id,body) values(message,item,buyer,'Synthetic question');
  insert into public.marketplace_listings(id,seller_id,title,price,description)
    values(other_item,buyer,'Synthetic frame','£10','Isolated moderation test');
  insert into public.listing_contacts(listing_id,seller_id,contact) values(other_item,buyer,'Synthetic contact');
  perform set_config('request.jwt.claim.sub',seller::text,true);
  insert into public.content_reports(id,reporter_id,content_type,content_id,reported_user_id,reason)
    values(ticket,seller,'marketplace_comment',message,buyer,'Synthetic report');
  insert into public.user_blocks(blocker_id,blocked_id) values(seller,buyer);
  assert not exists(select from public.listing_contacts where listing_id=other_item),'Blocker sees contact';
  assert not exists(select from public.marketplace_comments where id=message),'Blocker sees comment';
  perform set_config('request.jwt.claim.sub',buyer::text,true);
  assert not exists(select from public.listing_contacts where listing_id=item),'Blocked member sees seller contact';
  assert not exists(select from public.user_blocks where blocker_id=seller),'Leaked block list';
  assert not exists(select from public.content_reports where id=ticket),'Leaked report';
  begin
    insert into public.marketplace_comments(listing_id,author_id,body) values(item,buyer,'Synthetic follow-up');
    raise exception 'Blocked member could comment';
  exception when insufficient_privilege then null; end;
  begin
    perform public.resolve_content_report(ticket,true);
    raise exception 'Ordinary member moderated';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',third_party::text,true);
  assert exists(select from public.listing_contacts where listing_id=item),'Unrelated member lost access';
  insert into public.marketplace_comments(listing_id,author_id,body) values(item,third_party,'Synthetic other member');
  perform set_config('request.jwt.claim.sub',moderator::text,true);
  assert exists(select from public.content_reports where id=ticket and status='open');
  assert public.resolve_content_report(ticket,true)='actioned';
  assert public.resolve_content_report(ticket,true)='closed';
  assert not exists(select from public.marketplace_comments where id=message);
  perform set_config('request.jwt.claim.sub',seller::text,true);
  delete from public.user_blocks where blocker_id=seller and blocked_id=buyer;
  perform set_config('request.jwt.claim.sub',buyer::text,true);
  assert exists(select from public.listing_contacts where listing_id=item),'Unblock failed';
  insert into public.marketplace_comments(listing_id,author_id,body) values(item,buyer,'After unblock');
  reset role;
  assert (select count(*) from public.audit_logs where action='remove_reported_content' and entity_id=message::text)=1;
  set local role anon;
  perform set_config('request.jwt.claim.sub','',true);
  assert not has_table_privilege(current_user,'public.listing_contacts','select');
  assert not has_table_privilege(current_user,'public.marketplace_comments','select');
end;
$test$;
select 'Mutual blocks, access, moderation, retry, audit and unblock passed' as result;
rollback;
