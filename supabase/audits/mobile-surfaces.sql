-- Phase 3 only. Run inside a transaction after applying candidate, then ROLLBACK.
do $test$
declare
 a uuid; sid uuid; t text; n int; channel uuid; topic uuid; prior_listing uuid; listing uuid:=gen_random_uuid();
begin
 foreach a in array array['94d3e1ba-f2cc-4c9d-901c-000000000001','94d3e1ba-f2cc-4c9d-901c-000000000006']::uuid[] loop
  select s.id into strict sid from auth.sessions s join auth.users u on s.user_id=u.id
    where u.id=a and u.email like 'rc241-%@example.invalid' order by s.created_at desc limit 1;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated','session_id',sid)::text,true);
  update app_private.admission set marketplace=true,community=true;
  if not app_private.surface_enabled('community') or not app_private.surface_enabled('marketplace') then raise exception 'Expected eligible session'; end if;
  set local role authenticated;
  select id into strict channel from public.discussion_channels where scope='national' order by id limit 1;
  select id into strict topic from public.create_discussion_with_first_post(channel,'Synthetic discussion','Rollback rehearsal',null);
  if not exists(select from public.discussion_posts where thread_id=topic) then raise exception 'Missing first post'; end if;
  insert into public.marketplace_listings(id,seller_id,title,price,condition,description)
    values(listing,a,'Synthetic fixture',12,'Used','Rollback only');
  if exists(select from public.listing_covers(array[listing])) then raise exception 'Unexpected cover'; end if;
  begin
   update public.marketplace_listings set image_urls=array['https://example.invalid/unreviewed.jpg'] where id=listing;
   raise exception 'Unexpected legacy image';
  exception when insufficient_privilege then null; end;
  reset role;
  update app_private.admission set marketplace=false;
  if not app_private.surface_enabled('community') or app_private.surface_enabled('marketplace') then raise exception 'Independent switches'; end if;
  update app_private.admission set community=false,marketplace=true;
  if app_private.surface_enabled('community') or not app_private.surface_enabled('marketplace') then raise exception 'Community disabled marketplace'; end if;
  set local role authenticated;
  if not exists(select from public.marketplace_listings where id=listing) then raise exception 'Enabled listing hidden'; end if;
  begin
    perform public.create_discussion_with_first_post(channel,'Synthetic discussion','Should be denied',null);
    raise exception 'Unexpected discussion';
  exception when insufficient_privilege then null; end;
  update public.discussion_posts set body='Unexpected' where thread_id=topic;
  if found then raise exception 'Unexpected post change'; end if;
  delete from public.discussion_threads where id=topic;
  if found then raise exception 'Unexpected thread removal'; end if;
  reset role;
  update app_private.admission set marketplace=false;
  set local role authenticated;
  foreach t in array array['discussion_channels','discussion_threads','discussion_posts','thread_reactions',
   'marketplace_listings','marketplace_comments','listing_contacts'] loop
   begin
    execute format('select count(*) from public.%I',t) into n;
    if n<>0 then raise exception 'Visible while closed %',t; end if;
   exception when insufficient_privilege then null; end;
  end loop;
  begin
   insert into public.marketplace_listings(seller_id,title,price,condition,description)
    values(a,'Closed',12,'Used','Rollback only');
   raise exception 'Unexpected insert';
  exception when insufficient_privilege then null; end;
  update public.marketplace_listings set title='Closed' where id=listing;
  if found then raise exception 'Unexpected edit'; end if;
  delete from public.marketplace_listings where id=listing;
  if found then raise exception 'Unexpected removal'; end if;
  reset role;
  if prior_listing is not null then
   set local role authenticated;
   if not public.can_moderate() then raise exception 'Expected admin'; end if;
   begin
    perform public.review_audience('listing',prior_listing,true,'Synthetic approval');
    raise exception 'Closed surface approved';
   exception when insufficient_privilege then null; end;
   perform public.review_audience('listing',prior_listing,false,'Synthetic withdrawal');
   begin
    perform public.submit_case('marketplace_listing',prior_listing,'Something else');
    raise exception 'Closed surface target accessible';
   exception when insufficient_privilege then null; end;
   reset role;
  end if;
  prior_listing:=listing;
  if app_private.media_subject_allowed('listing',listing,a,true) then raise exception 'Media exposed'; end if;
  update app_private.admission set community=true,marketplace=true;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated','session_id',gen_random_uuid())::text,true);
  set local role authenticated;
  if exists(select from public.marketplace_listings where id=listing) or exists(select from public.discussion_posts where thread_id=topic)
    then raise exception 'Unknown session accepted';end if;
  reset role;
  perform set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated','session_id',sid)::text,true);
  update app_private.accounts set state='suspended' where uid=a;
  if app_private.surface_enabled('community') or app_private.surface_enabled('marketplace') then raise exception 'Suspension ignored'; end if;
  update app_private.accounts set state='active',band='junior' where uid=a;
  if app_private.surface_enabled('community') or app_private.surface_enabled('marketplace') then raise exception 'Age ignored'; end if;
  update app_private.accounts set band='adult' where uid=a;
  listing:=gen_random_uuid();
 end loop;
 perform set_config('request.jwt.claims','{}',true);
 set local role anon;
 foreach t in array array['discussion_channels','discussion_threads','discussion_posts','thread_reactions',
   'marketplace_listings','marketplace_comments','listing_contacts'] loop
   begin
    execute format('select count(*) from public.%I',t) into n;
    if n<>0 then raise exception 'Guest read %',t; end if;
   exception when insufficient_privilege then null; end;
 end loop;
 reset role;
 if app_private.surface_enabled('community') or app_private.surface_enabled('marketplace') then raise exception 'Guest allowed'; end if;
 begin
  update app_private.admission set mode='public',juniors=true;
  raise exception 'Unexpected junior registration';
 exception when check_violation then null; end;
end $test$;
select 'surface checks passed' as result;
rollback;
