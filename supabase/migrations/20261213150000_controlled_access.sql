-- Rehearse atomically. Requires reviewed backfill of existing accounts before commit.
-- No implicit grandfathering, no grants to live accounts, no change to sporting rows.
create table app_private.admission (
 singleton boolean primary key default true check(singleton),
 mode text not null default 'closed' check(mode in ('closed','invited','public')),
 juniors boolean not null default false, community boolean not null default false,
 marketplace boolean not null default false, photos boolean not null default false,
 check (not juniors or mode='public')
);
insert into app_private.admission default values;
create table app_private.invites (
 email_hash bytea primary key, expires_at timestamptz not null, consumed_at timestamptz
);
create table app_private.accounts (
 uid uuid primary key references auth.users on delete cascade,
 band text not null check(band in ('adult','junior','disputed')),
 state text not null default 'active' check(state in ('active','suspended','banned')),
 revision bigint not null default 1, declared_at timestamptz default now(), media_deletion_started_at timestamptz
);
create table app_private.decisions (
 seq bigint generated always as identity primary key, actor uuid, subject uuid,
 action text not null, reason text not null check(length(trim(reason)) between 5 and 500),
 at_time timestamptz default now(), club uuid, previous text
);
create table app_private.guardians (
 membership uuid primary key references public.user_roles on delete cascade,
 official uuid not null, confirmed_at timestamptz default now()
);
do $$
declare t text;
begin
 foreach t in array array['admission','invites','accounts','decisions','guardians'] loop
  execute format('alter table app_private.%I enable row level security',t);
  execute format('revoke all on app_private.%I from public,anon,authenticated',t);
 end loop;
end $$;

-- Invitation issued by operator SQL with a bound normalised email, never by the app.
create function app_private.admit() returns trigger language plpgsql security definer set search_path='' as $$
declare cfg app_private.admission; age_group text:=new.raw_user_meta_data->>'age_band';
begin
 select * into strict cfg from app_private.admission for share;
 if cfg.mode='closed' or coalesce(trim(new.email),'')='' or coalesce(age_group,'') not in ('adult','junior')
    or (age_group='junior' and not cfg.juniors)
    or new.raw_user_meta_data->>'terms_accepted' is distinct from 'true'
    or new.is_anonymous is true then raise exception 'Registration unavailable' using errcode='42501'; end if;
 if cfg.mode='invited' then
   update app_private.invites set consumed_at=clock_timestamp()
    where email_hash=sha256(convert_to(lower(trim(new.email)),'UTF8'))
      and consumed_at is null and expires_at>clock_timestamp();
   if not found then raise exception 'Registration unavailable' using errcode='42501'; end if;
 end if;
 insert into app_private.accounts(uid,band) values(new.id,age_group);
 return new;
end $$;
create trigger controlled_registration after insert on auth.users for each row execute function app_private.admit();

create function app_private.band(who uuid) returns text language sql stable security definer set search_path='' as $$
 select coalesce((select a.band from app_private.accounts a cross join app_private.admission c
  join auth.users u on u.id=who and u.email_confirmed_at is not null
  where a.uid=who and a.state='active' and a.media_deletion_started_at is null and (a.band='adult' or (a.band='junior' and c.juniors))), 'disputed')
$$;
create function app_private.has_active_session(who uuid, session_claim text) returns boolean
 language sql stable security definer set search_path='' as $$
 select exists(select from auth.sessions s where s.user_id=who
  and s.id=case when session_claim ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
       then session_claim::uuid end
  and (s.not_after is null or s.not_after>now()))
$$;
revoke all on function app_private.has_active_session(uuid,text) from public,anon,authenticated;
create function app_private.my_band() returns text language sql stable security definer set search_path='' as $$
 select case when app_private.has_active_session(auth.uid(),auth.jwt()->>'session_id')
  then app_private.band(auth.uid()) else 'disputed' end
$$;
create function public.account_access() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('band',app_private.my_band(),'revision',coalesce(a.revision,0),
 'marketplace',c.marketplace,'community',c.community,'photos',c.photos,
 'deletion_pending',a.media_deletion_started_at is not null and app_private.has_active_session(auth.uid(),auth.jwt()->>'session_id'))
 from app_private.admission c left join app_private.accounts a on a.uid=auth.uid()
$$;
create function public.registration_options() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('mode',mode,'juniors',juniors) from app_private.admission
$$;
revoke all on function public.registration_options() from public;
grant execute on function public.registration_options() to anon,authenticated;

-- Gate the original definer bodies without changing signatures or caller checks.
do $$
declare f record; src text;
begin
 for f in select p.oid,p.proname,l.lanname from pg_proc p join pg_language l on p.prolang=l.oid
  where p.pronamespace='public'::regnamespace and p.prosecdef and p.proname in
  ('is_app_admin','has_permission','has_club_role','can_create_league','preview_standings_result',
   'publish_standings_result','adjust_automatic_standings','configure_standings_fixture',
   'save_standings_season','remove_club_member','correct_profile_name') loop
   src:=pg_get_functiondef(f.oid);
   if f.lanname='sql' then
    if (select prorettype from pg_proc where oid=f.oid)<>'boolean'::regtype then raise exception 'Unexpected routine'; end if;
    src:=replace(src,'$function$'||(select prosrc from pg_proc where oid=f.oid)||'$function$',
       '$function$ select app_private.my_band()=''adult'' and ('||rtrim((select prosrc from pg_proc where oid=f.oid),E' ;\n\t')||') $function$');
   else
    src:=regexp_replace(src,'\mbegin\M','begin if app_private.my_band()<>''adult'' then raise exception ''Adult permission required'' using errcode=''42501''; end if;', 'i');
   end if;
   if src not like '%app_private.my_band()%' then raise exception 'Check routine %',f.proname; end if;
   execute src;
 end loop;
end $$;

create function app_private.can_see_member(who uuid, club uuid) returns boolean
 language sql stable security definer set search_path='' as $$
 select who=auth.uid() or (app_private.my_band()='adult' and app_private.marketplace_interaction_allowed(who)
   and (public.is_app_admin() or public.has_club_role(club,'{club_secretary,manager}')
   or public.has_permission('manage_members',club,null)
   or (app_private.band(who)='adult' and public.is_approved_club_member(club))))
$$;
create or replace function public.app_list_profiles()
 returns table(id uuid,full_name text,email text,base_roles text[])
 language plpgsql stable security definer set search_path='' as $$
begin
 return query select p.id,p.full_name,null::text,
   case when p.id=auth.uid() or public.is_app_admin() then p.base_roles::text[] else '{}'::text[] end
 from public.profiles p where app_private.my_band() in ('junior','adult') and
 (p.id=auth.uid() or (public.is_app_admin() and app_private.band(p.id)='adult')
  or exists(select from public.user_roles m where m.user_id=p.id and
    app_private.can_see_member(p.id,m.club_id) and (m.status='approved' or
    public.has_club_role(m.club_id,'{club_secretary,manager}') or public.has_permission('manage_members',m.club_id,null))))
 order by p.full_name;
end $$;
create policy "Own profile reads" on public.profiles as restrictive for select to authenticated using(id=auth.uid());
create policy "Relevant membership only" on public.user_roles as restrictive for select to authenticated
 using(app_private.can_see_member(user_id,club_id));
create function app_private.attendance(who uuid, event uuid) returns boolean language sql stable security definer set search_path='' as $$
 select who=auth.uid() or (app_private.my_band()='adult' and app_private.marketplace_interaction_allowed(who)
 and exists(select from public.user_roles m join public.club_events e on e.id=event
 where m.user_id=who and m.status='approved' and (m.club_id=e.club_id or m.club_id=any(e.participating_club_ids))
 and public.has_club_role(m.club_id,'{club_secretary,manager}')))
$$;
create policy "Need to know attendance" on public.event_availability as restrictive for select to authenticated
 using(app_private.attendance(user_id,event_id));
-- Only an approved officer projection, never expose an arbitrary age oracle.
create function app_private.officers() returns table(club_id uuid,full_name text,roles text[])
 language sql stable security definer set search_path='' as $$
 select ur.club_id,p.full_name,array(select r::text from unnest(ur.roles) r where r::text in ('club_secretary','manager')) roles
 from public.user_roles ur join public.profiles p on p.id=ur.user_id
 where ur.status='approved' and ur.roles && '{club_secretary,manager}'::public.user_role[]
 and app_private.band(ur.user_id)='adult';
$$;
revoke all on function app_private.officers() from public;
grant execute on function app_private.officers() to anon,authenticated;
create or replace view public.club_leaders_public with (security_invoker=true) as
 select club_id,null::uuid as user_id,full_name,roles from app_private.officers();
revoke all on public.club_leaders_public from public,anon,authenticated;
grant select(club_id,full_name,roles) on public.club_leaders_public to anon,authenticated;

-- Deny unknown, disputed and suspended accounts. Preserve existing permissive checks.
do $$
declare t text;
begin
 for t in select tablename from pg_tables where schemaname='public' and rowsecurity loop
  execute format('create policy "Account eligibility" on public.%I as restrictive for all to authenticated using ((select app_private.my_band()) in (''adult'',''junior''))',t);
  if t not in ('profiles','user_roles','event_availability','content_reports','user_blocks','club_follows','match_follows','club_announcement_dismissals','championship_follows') then
   execute format('create policy "Adult insert" on public.%I as restrictive for insert to authenticated with check ((select app_private.my_band())=''adult'')',t);
   execute format('create policy "Adult update" on public.%I as restrictive for update to authenticated using ((select app_private.my_band())=''adult'')',t);
   execute format('create policy "Adult delete" on public.%I as restrictive for delete to authenticated using ((select app_private.my_band())=''adult'')',t);
  end if;
 end loop;
 foreach t in array array['marketplace_listings','listing_contacts','marketplace_comments','discussion_threads','discussion_posts','thread_reactions','admin_grants','audit_logs','app_suggestions'] loop
  execute format('create policy "No guest or junior raw records" on public.%I as restrictive for select to anon,authenticated using ((select app_private.my_band())=''adult'')',t);
 end loop;
end $$;
create policy "Private image isolation" on storage.objects as restrictive for all to authenticated
 using(bucket_id in ('regulation-pdfs','featured-media','club-logos') or (select app_private.my_band())='adult')
 with check((select app_private.my_band())='adult');
-- New community uploads go through review. Existing reads and deletion policies stay intact.
create policy "No legacy member uploads" on storage.objects as restrictive for insert to authenticated
 with check(bucket_id not in ('discussion-photos','club-discussion-photos'));
create policy "Block thread contact" on public.discussion_threads as restrictive to authenticated
 using(app_private.marketplace_interaction_allowed(author_id));
create policy "Block post contact" on public.discussion_posts as restrictive to authenticated
 using(app_private.marketplace_interaction_allowed(author_id));
create policy "Blocked sellers hidden" on public.marketplace_listings as restrictive for select to authenticated
 using(app_private.marketplace_interaction_allowed(seller_id));

-- Membership and delegation checks also cover direct REST writes.
create function app_private.guard_roles() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='admin_grants' then
   if new.revoked_at is null and app_private.band(new.user_id)<>'adult' then raise exception 'Adult recipient required'; end if;
 elsif tg_table_name='profiles' then
   if app_private.band(new.id)<>'adult' and not (new.base_roles <@ '{rider,volunteer,spectator}'::public.user_role[])
   then raise exception 'Restricted profile'; end if;
 else
   if app_private.band(new.user_id)<>'adult' then
    if not (new.roles <@ '{rider,volunteer,spectator}'::public.user_role[]) then raise exception 'Restricted membership'; end if;
    if new.status='approved' and not exists(select from app_private.guardians where membership=new.id)
    then raise exception 'Secretary confirmation required'; end if;
   end if;
   if new.status<>'approved' then delete from app_private.guardians where membership=new.id; end if;
 end if;
 return new;
end $$;
create trigger age_grant before insert or update on public.admin_grants for each row execute function app_private.guard_roles();
create trigger age_membership before insert or update on public.user_roles for each row execute function app_private.guard_roles();
create trigger age_profile before insert or update on public.profiles for each row execute function app_private.guard_roles();

create function public.junior_membership(request_id uuid, consent_confirmed boolean) returns void
 language plpgsql security definer set search_path='' as $$
declare m public.user_roles;
begin
 select * into strict m from public.user_roles where id=request_id for update;
 if app_private.band(m.user_id)<>'junior' or m.user_id=auth.uid() or
   not (public.has_club_role(m.club_id,'{club_secretary}') or
    (consent_confirmed is false and public.is_app_admin())) then raise exception 'Secretary required'; end if;
 if consent_confirmed is true and m.status='pending' then
   insert into app_private.guardians(membership,official) values(m.id,auth.uid());
   update public.user_roles set status='approved' where id=m.id;
 elsif consent_confirmed is false and m.status='approved' then
   update public.user_roles set status='pending' where id=m.id;
   delete from public.event_availability where user_id=m.user_id and event_id in
    (select id from public.club_events where club_id=m.club_id or m.club_id=any(participating_club_ids));
 else raise exception 'Check current membership'; end if;
 insert into app_private.decisions(actor,subject,action,reason,club)
 values(auth.uid(),m.user_id,'membership',case when consent_confirmed then 'Guardian permission confirmed' else 'Guardian permission withdrawn' end,m.club_id);
end $$;
create function public.junior_memberships() returns setof uuid language sql stable security definer set search_path='' as $$
 select id from public.user_roles where app_private.band(user_id)='junior'
 and (public.has_club_role(club_id,'{club_secretary,manager}') or public.is_app_admin() or public.has_permission('manage_members',club_id,null))
$$;

create function public.review_account(target uuid, decision text, expected bigint, reason_text text, confirmed boolean)
 returns void language plpgsql security definer set search_path='' as $$
declare a app_private.accounts;
begin
 if confirmed is not true or target=auth.uid() or not (public.is_app_admin() or
   (decision='suspended' and public.can_moderate())) or decision is null then raise exception 'Review denied'; end if;
 select * into strict a from app_private.accounts where uid=target for update;
 if expected is distinct from a.revision or a.state='banned' then raise exception 'Account changed or permanently banned'; end if;
 if not public.is_app_admin() and (exists(select from public.admin_grants where user_id=target and revoked_at is null)
   or exists(select from public.profiles where id=target and 'admin'=any(base_roles))
   or exists(select from public.user_roles where user_id=target and 'admin'=any(roles))) then raise exception 'Escalate to global admin'; end if;
 if decision in ('adult','junior','disputed') and public.is_app_admin() then
   if decision=a.band then raise exception 'No change'; end if;
   update app_private.accounts set band=decision,revision=revision+1 where uid=target;
   -- Require fresh grants after any correction. Never revive dormant privileges.
   update public.admin_grants set revoked_at=now() where user_id=target and revoked_at is null;
   update public.profiles set base_roles=array(select r from unnest(base_roles) r where r::text in ('rider','volunteer','spectator')),expo_push_token=null where id=target;
   update public.user_roles set roles=array(select r from unnest(roles) r where r::text in ('rider','volunteer','spectator')),status='pending' where user_id=target;
   update public.club_events set scorekeeper_ids=array_remove(scorekeeper_ids,target)
    where target=any(scorekeeper_ids) and nullif(trim(result_summary),'') is null;
 elsif decision in ('suspended','banned','active') then
   update app_private.accounts set state=decision,revision=revision+1 where uid=target;
   if decision<>'active' then update public.profiles set expo_push_token=null where id=target; end if;
 else raise exception 'Invalid decision'; end if;
 insert into app_private.decisions(actor,subject,action,reason,previous)
 values(auth.uid(),target,decision,trim(reason_text),a.band||'/'||a.state);
 delete from auth.sessions where user_id=target;
end $$;
create function public.account_review_info(target uuid, purpose text) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not public.is_app_admin() then raise exception 'Global review only'; end if;
 insert into app_private.decisions(actor,subject,action,reason) values(auth.uid(),target,'account lookup',trim(purpose));
 return (select jsonb_build_object('revision',a.revision,'band',a.band,'state',a.state,'name',p.full_name)
  from app_private.accounts a join public.profiles p on p.id=a.uid where a.uid=target);
end $$;

-- Keep reporter identifiers and sensitive cases out of the generic moderation feed.
create policy "Read reports via case feed" on public.content_reports as restrictive for select to authenticated using(false);
create policy "Resolve via audited decision" on public.content_reports as restrictive for update to authenticated using(false);
create function app_private.case_club(kind text, item uuid) returns uuid language sql stable security definer set search_path='' as $$
 select c.club_id from public.discussion_threads t join public.discussion_channels c on c.id=t.channel_id
 where c.scope='club' and ((kind='forum_thread' and t.id=item) or
 (kind='forum_post' and t.id=(select thread_id from public.discussion_posts where id=item)))
$$;
create function app_private.case_allowed(r public.content_reports) returns boolean language sql stable security definer set search_path='' as $$
 select public.is_app_admin() or (r.reason<>'Safeguarding concern' and
 (public.can_moderate() or public.has_club_role(app_private.case_club(r.content_type,r.content_id),'{club_secretary}')))
$$;
create function public.case_feed() returns table(id uuid,content_type text,reason text,content_preview text,created_at timestamptz)
 language sql stable security definer set search_path='' as $$
 select r.id,r.content_type,r.reason,r.content_preview,r.created_at from public.content_reports r
 where r.status='open' and app_private.case_allowed(r) order by r.created_at
$$;
create function public.case_decision(ticket uuid, outcome text, explanation text) returns void
 language plpgsql security definer set search_path='' as $$
declare r public.content_reports; c uuid; author uuid;
begin
 select * into strict r from public.content_reports where id=ticket and status='open' for update;
 if app_private.case_allowed(r) is not true then raise exception 'Review denied'; end if;
 c:=app_private.case_club(r.content_type,r.content_id);
 -- Resolve the real author from the content. Never trust the reporter's target field.
 author:=case r.content_type
 when 'forum_thread' then (select author_id from public.discussion_threads where id=r.content_id)
 when 'forum_post' then (select author_id from public.discussion_posts where id=r.content_id)
 when 'marketplace_comment' then (select author_id from public.marketplace_comments where id=r.content_id)
 when 'marketplace_listing' then (select seller_id from public.marketplace_listings where id=r.content_id) end;
 if outcome='escalate' then
   update public.content_reports set reason='Safeguarding concern' where id=ticket;
 elsif outcome='suspend' and public.can_moderate() then
   perform public.review_account(author,'suspended',(select revision from app_private.accounts where uid=author),explanation,true);
 elsif outcome in ('remove','dismiss') then
   if outcome='remove' then
    if author is null then raise exception 'Content unavailable'; end if;
    case r.content_type
    when 'forum_thread' then delete from public.discussion_threads where id=r.content_id;
    when 'forum_post' then delete from public.discussion_posts where id=r.content_id;
    when 'marketplace_comment' then delete from public.marketplace_comments where id=r.content_id;
    when 'marketplace_listing' then delete from public.marketplace_listings where id=r.content_id;
    end case;
   end if;
   update public.content_reports set status=case when outcome='dismiss' then 'dismissed' else 'actioned' end,resolved_by=auth.uid(),resolved_at=now() where id=ticket;
 else raise exception 'Review denied'; end if;
 insert into app_private.decisions(actor,subject,action,reason,club)
 values(auth.uid(),ticket,case when r.reason='Safeguarding concern' then 'confidential ' else 'case ' end||outcome,explanation,case when outcome='escalate' then null else c end);
end $$;
create function public.case_history() returns table(action text,reason text,at_time timestamptz)
 language sql stable security definer set search_path='' as $$
 select d.action,d.reason,d.at_time from app_private.decisions d where public.is_app_admin() or
 (d.action in ('case remove','case dismiss') and
 (public.can_moderate() or public.has_club_role(d.club,'{club_secretary}')))
 order by d.seq desc limit 50
$$;
revoke execute on function public.resolve_content_report(uuid,boolean) from public,anon,authenticated;

do $$
declare f regprocedure;
begin
 for f in select oid::regprocedure from pg_proc where pronamespace='public'::regnamespace and proname in
 ('account_access','account_review_info','review_account','junior_membership','junior_memberships','case_feed','case_decision','case_history') loop
 execute format('revoke all on function %s from public,anon',f);
 execute format('grant execute on function %s to authenticated',f);
 end loop;
end $$;
revoke all on function app_private.band(uuid),app_private.admit(),app_private.guard_roles(),
 app_private.case_club(text,uuid),app_private.case_allowed(public.content_reports) from public,anon,authenticated;
revoke all on function app_private.my_band(),app_private.can_see_member(uuid,uuid),app_private.attendance(uuid,uuid) from public;
grant execute on function app_private.my_band() to anon,authenticated;
grant execute on function app_private.can_see_member(uuid,uuid),app_private.attendance(uuid,uuid) to authenticated;

-- Exact, purpose-logged lookup for corrections, including non-directory accounts.
create function public.find_account_for_review(address text,purpose text) returns uuid
 language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 if not public.is_app_admin() then raise exception 'Administrator only'; end if;
 select id into strict target from auth.users where lower(email)=lower(trim(address));
 insert into app_private.decisions(actor,subject,action,reason) values(auth.uid(),target,'support lookup',purpose);
 return target;
end $$;

-- No automatically approved user text or photos on junior surfaces. Approved
-- snippets are bound to the exact source version. Edits invalidate approval.
create table app_private.audience_reviews (
 kind text check(kind in ('listing','thread','post')), item uuid, digest bytea not null,
 reviewer uuid not null, reviewed_at timestamptz default now(), primary key(kind,item)
);
alter table app_private.audience_reviews enable row level security;
revoke all on app_private.audience_reviews from public,anon,authenticated;
create function app_private.contact_risk(value text) returns boolean language sql immutable set search_path='' as $$
 select lower(normalize(coalesce(value,''),NFKC)) ~ '(@|https?:|www[.]|[[:alpha:]]+[.][[:alpha:]]{2,}|[0-9]([[:space:]()+.-]*[0-9]){5}|whatsapp|snapchat|telegram|instagram|message me|dm me)'
$$;
create function public.review_audience(kind_name text,source_id uuid,approved boolean,reason_text text) returns void
 language plpgsql security definer set search_path='' as $$
declare doc jsonb;
begin
 if not public.can_moderate() then raise exception 'Moderator required'; end if;
 if approved then
  case kind_name
   when 'listing' then select to_jsonb(l) into doc from public.marketplace_listings l where id=source_id for share;
   when 'thread' then select to_jsonb(t) into doc from public.discussion_threads t where id=source_id for share;
   when 'post' then select to_jsonb(p) into doc from public.discussion_posts p where id=source_id for share;
  end case;
  if doc is null or coalesce(doc->>'seller_id',doc->>'author_id')=auth.uid()::text or
   app_private.contact_risk(concat_ws(' ',doc->>'title',doc->>'description',doc->>'body',doc->>'price',doc->>'condition'))
   then raise exception 'Check source and contact information'; end if;
  insert into app_private.audience_reviews(kind,item,digest,reviewer)
  values(kind_name,source_id,sha256(convert_to(doc::text,'UTF8')),auth.uid())
  on conflict(kind,item) do update set digest=excluded.digest,reviewer=excluded.reviewer,reviewed_at=now();
 else delete from app_private.audience_reviews where kind=kind_name and item=source_id; end if;
 insert into app_private.decisions(actor,subject,action,reason) values(auth.uid(),source_id,'audience '||approved::text,reason_text);
end $$;
create function public.junior_catalogue() returns table(id uuid,title text,description text,price text,condition text,is_sold boolean)
 language sql stable security definer set search_path='' as $$
 select l.id,l.title,l.description,l.price::text,l.condition::text,l.is_sold
 from public.marketplace_listings l join app_private.audience_reviews r on r.kind='listing' and r.item=l.id
 where app_private.my_band()='junior' and (select marketplace from app_private.admission)
 and app_private.band(l.seller_id)='adult' and app_private.marketplace_interaction_allowed(l.seller_id)
 and r.digest=sha256(convert_to(to_jsonb(l)::text,'UTF8'))
$$;
-- Only existing public or approved club channels. Do not expose author IDs.
create function public.junior_discussion(channel uuid,topic uuid default null)
 returns table(id uuid,body text,created_at timestamptz,mine boolean) language sql stable security definer set search_path='' as $$
 with topics as (
 select t.* from public.discussion_threads t join public.discussion_channels c on c.id=t.channel_id
 join app_private.audience_reviews r on r.item=t.id and r.kind='thread'
 where c.id=channel and (c.scope='public' or (c.scope='club' and public.is_approved_club_member(c.club_id)))
 and app_private.my_band()='junior' and (select community from app_private.admission)
 and r.digest=sha256(convert_to(to_jsonb(t)::text,'UTF8')) and app_private.marketplace_interaction_allowed(t.author_id)
 )
 select t.id,t.title,t.created_at,t.author_id=auth.uid() from topics t where topic is null
 union all
 select p.id,p.body,p.created_at,p.author_id=auth.uid() from public.discussion_posts p join topics t on p.thread_id=t.id
 join app_private.audience_reviews r on r.item=p.id and r.kind='post'
 where t.id=topic and r.digest=sha256(convert_to(to_jsonb(p)::text,'UTF8'))
 and app_private.marketplace_interaction_allowed(p.author_id)
 order by 3
$$;
create function public.junior_block(channel uuid,topic uuid,item uuid) returns void
 language plpgsql security definer set search_path='' as $$
declare author uuid;
begin
 if not exists(select from public.junior_discussion(channel,topic) d where d.id=item) then raise exception 'Unavailable'; end if;
 if topic is null then select author_id into author from public.discussion_threads where id=item;
 else select author_id into author from public.discussion_posts where id=item; end if;
 if author=auth.uid() then raise exception 'Cannot block yourself'; end if;
 insert into public.user_blocks(blocker_id,blocked_id) values(auth.uid(),author) on conflict do nothing;
end $$;
-- Junior submissions stay private until a moderator reviews them.
create table app_private.submissions(
 id uuid primary key default gen_random_uuid(), author uuid references auth.users on delete cascade,
 channel uuid references public.discussion_channels on delete cascade,
 topic uuid references public.discussion_threads on delete cascade, body text not null,
 created_at timestamptz default now()
);
alter table app_private.submissions enable row level security;
revoke all on app_private.submissions from public,anon,authenticated;
create function public.submit_discussion(channel_id uuid,thread_id uuid,message text) returns void
 language plpgsql security definer set search_path='' as $$
begin
 if app_private.my_band()<>'junior' or not (select community from app_private.admission)
 or not exists(select from public.discussion_channels c where c.id=channel_id and
 (c.scope='public' or (c.scope='club' and public.is_approved_club_member(c.club_id))))
 or (thread_id is not null and not exists(select from public.junior_discussion(channel_id,null) t where t.id=thread_id))
 or length(trim(message)) not between 3 and 160 or app_private.contact_risk(message)
 then raise exception 'Check channel, length and personal details'; end if;
 perform public.check_community_text(message);
 insert into app_private.submissions(author,channel,topic,body) values(auth.uid(),channel_id,thread_id,trim(message));
end $$;
create function public.pending_discussions() returns table(id uuid,body text,topic uuid) language sql stable security definer set search_path='' as $$
 select s.id,s.body,s.topic from app_private.submissions s where public.can_moderate() order by s.created_at
$$;
create function public.decide_discussion(candidate uuid,approve boolean,reason_text text) returns void
 language plpgsql security definer set search_path='' as $$
declare s app_private.submissions; target uuid; kind text;
begin
 if not public.can_moderate() then raise exception 'Moderator required'; end if;
 delete from app_private.submissions where id=candidate returning * into strict s;
 if approve then
  if app_private.band(s.author)<>'junior' or not (select community from app_private.admission)
  or not exists(select from public.discussion_channels c where c.id=s.channel and (c.scope='public' or
    (c.scope='club' and exists(select from public.user_roles m where m.club_id=c.club_id and m.user_id=s.author and m.status='approved'))))
  then raise exception 'Recheck author eligibility'; end if;
  if s.topic is null then
   insert into public.discussion_threads(channel_id,author_id,title) values(s.channel,s.author,s.body) returning id into target;
   kind:='thread';
  else
   if not exists(select from public.discussion_threads t join app_private.audience_reviews r on r.item=t.id and r.kind='thread'
     where t.id=s.topic and t.channel_id=s.channel and r.digest=sha256(convert_to(to_jsonb(t)::text,'UTF8'))
     and not exists(select from public.user_blocks b where (b.blocker_id,b.blocked_id) in ((s.author,t.author_id),(t.author_id,s.author))))
    then raise exception 'Thread unavailable'; end if;
   insert into public.discussion_posts(thread_id,author_id,body) values(s.topic,s.author,s.body) returning id into target;
   kind:='post';
  end if;
  perform public.review_audience(kind,target,true,reason_text);
 else
  insert into app_private.decisions(actor,subject,action,reason) values(auth.uid(),candidate,'reject',reason_text);
 end if;
end $$;
do $$
declare f regprocedure;
begin
 for f in select oid::regprocedure from pg_proc where pronamespace='public'::regnamespace and proname in
 ('find_account_for_review','review_audience','junior_catalogue','junior_discussion','junior_block','submit_discussion','pending_discussions','decide_discussion') loop
 execute format('revoke all on function %s from public,anon',f);
 execute format('grant execute on function %s to authenticated',f);
 end loop;
end $$;

-- No silent role edits when direct profile SELECT is restricted.
create function public.set_adult_roles(target uuid, granted public.user_role[]) returns void
 language plpgsql security definer set search_path='' as $$
begin
 if not public.is_app_admin() or target=auth.uid() or app_private.band(target)<>'adult'
   or coalesce(cardinality(granted),0)=0 then raise exception 'Adult administrator required'; end if;
 update public.profiles set base_roles=granted where id=target;
 insert into app_private.decisions(actor,subject,action,reason) values(auth.uid(),target,'roles','Set roles '||granted::text);
end $$;
revoke all on function public.set_adult_roles(uuid,public.user_role[]) from public,anon;
grant execute on function public.set_adult_roles(uuid,public.user_role[]) to authenticated;
-- Require an unambiguous region before applying an existing region label.
create function app_private.unique_region(label text) returns boolean language sql stable security definer set search_path='' as $$
 select count(distinct coalesce(country,'United Kingdom'))<=1 from public.clubs where region=label
$$;
revoke all on function app_private.unique_region(text) from public,anon,authenticated;
do $$
declare f regprocedure; src text;
begin
 foreach f in array array['public.has_permission(text,uuid,text)'::regprocedure,'public.can_create_league(text)'::regprocedure] loop
 src:=regexp_replace(pg_get_functiondef(f),'g[.]scope_type[ ]*=[ ]*','g.scope_type=','g');
 if position('g.scope_type=''region''' in src)=0 then raise exception 'Review region grant changes % %',f,left(src,310); end if;
 execute replace(src,'g.scope_type=''region''','g.scope_type=''region'' and app_private.unique_region(g.scope_value)');
 end loop;
end $$;

-- Restricted photo references use opaque content IDs, not public account folders.
-- Only the media service can attach an object after re-encoding. No raw client policies.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('reviewed-photos','reviewed-photos',false,1048576,array['image/jpeg'])
 on conflict (id) do nothing;
do $$
begin
 perform 1 from storage.buckets
 where id='reviewed-photos' and name='reviewed-photos' and public is false
  and file_size_limit=1048576 and allowed_mime_types=array['image/jpeg']
 for share;
 if not found then
  raise exception 'Incompatible reviewed-photos bucket configuration' using errcode='23514';
 end if;
end $$;
create table app_private.media(
 id uuid primary key, owner_id uuid not null references auth.users on delete cascade,
 kind text not null check(kind in ('listing','thread','reply','profile')), subject uuid not null,
 status text not null default 'pending' check(status in ('pending','approved','removed')),
 rights_at timestamptz not null default now(), upload_ready boolean not null default false, reviewed_by uuid, reviewed_at timestamptz
);
alter table app_private.media enable row level security;
revoke all on app_private.media from public,anon,authenticated;
create function app_private.media_object_exists(owner_id uuid, asset uuid) returns boolean
 language sql stable security definer set search_path='' as $$
 select exists(select from storage.objects
  where bucket_id='reviewed-photos' and name=$1::text||'/'||$2::text||'.jpg')
$$;
revoke all on function app_private.media_object_exists(uuid,uuid) from public,anon,authenticated;

-- Shared eligibility for owner submission, subject visibility and delivery.
create function app_private.media_subject_allowed(kind text,subject uuid,owner_id uuid,uploading boolean)
returns boolean language sql stable security definer set search_path='' as $$
 select case $1
  when 'profile' then $2=$3 and $3=auth.uid()
  when 'listing' then exists(select from public.marketplace_listings l
   where l.id=$2 and l.seller_id=$3 and
   (case when $4 then app_private.my_band()='adult' and $3=auth.uid()
    else app_private.my_band()='adult' or exists(select from public.junior_catalogue() j where j.id=l.id) end))
  when 'thread' then exists(select from public.discussion_threads t join public.discussion_channels c on c.id=t.channel_id
   where t.id=$2 and t.author_id=$3 and c.scope='club' and public.is_approved_club_member(c.club_id)
   and app_private.marketplace_interaction_allowed(t.author_id)
   and (case when $4 then $3=auth.uid()
    else app_private.my_band()='adult' or exists(select from public.junior_discussion(c.id) j where j.id=t.id) end))
  when 'reply' then exists(select from public.discussion_posts p join public.discussion_threads t on t.id=p.thread_id
   join public.discussion_channels c on c.id=t.channel_id
   where p.id=$2 and p.author_id=$3 and c.scope='club' and public.is_approved_club_member(c.club_id)
   and app_private.marketplace_interaction_allowed(t.author_id)
   and app_private.marketplace_interaction_allowed(p.author_id)
   and (case when $4 then $3=auth.uid() and app_private.my_band()='adult'
    else app_private.my_band()='adult' or exists(select from public.junior_discussion(c.id,t.id) j where j.id=p.id) end))
  else false end
$$;
create function app_private.media_readable(m app_private.media,moderator boolean) returns boolean
language sql stable security definer set search_path='' as $$
 select (select photos from app_private.admission) and app_private.my_band() in ('adult','junior')
  and m.status<>'removed' and m.upload_ready and app_private.media_object_exists(m.owner_id,m.id)
  and app_private.band(m.owner_id) in ('adult','junior')
  and (case m.kind
   when 'profile' then m.subject=m.owner_id
   when 'listing' then exists(select from public.marketplace_listings l where l.id=m.subject and l.seller_id=m.owner_id)
   when 'thread' then exists(select from public.discussion_threads t where t.id=m.subject and t.author_id=m.owner_id)
   when 'reply' then exists(select from public.discussion_posts p where p.id=m.subject and p.author_id=m.owner_id)
   else false end)
  and (moderator or (m.status='approved' and app_private.marketplace_interaction_allowed(m.owner_id)
     and app_private.media_subject_allowed(m.kind,m.subject,m.owner_id,false)))
$$;
revoke all on function app_private.media_subject_allowed(text,uuid,uuid,boolean),
 app_private.media_readable(app_private.media,boolean) from public,anon,authenticated;

create function public.media_authorise(actor uuid, asset uuid, purpose text, source_id uuid, uploading boolean, session_claim text)
 returns text language plpgsql security definer set search_path='' as $$
declare m app_private.media; moderator boolean; band text:=app_private.band(actor);
begin
 if not app_private.has_active_session(actor,session_claim) or band not in ('adult','junior') or (select photos from app_private.admission) is not true then return null; end if;
 perform set_config('request.jwt.claim.sub',actor::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',actor,'session_id',session_claim)::text,true);
 moderator:=public.can_moderate();
 if uploading then
  perform pg_advisory_xact_lock(hashtextextended(actor::text,0));
  if app_private.band(actor) not in ('adult','junior')
    or app_private.media_subject_allowed(purpose,source_id,actor,true) is not true then return null; end if;
  if (select count(*) from app_private.media where owner_id=actor and rights_at>now()-interval '1 day')>=6 then return null; end if;
  insert into app_private.media(id,owner_id,kind,subject) values(asset,actor,purpose,source_id);
  return actor::text||'/'||asset::text||'.jpg';
 end if;
 select * into m from app_private.media where id=asset;
 if not found or not app_private.media_readable(m,moderator) then return null; end if;
 return m.owner_id::text||'/'||asset::text||'.jpg';
end $$;
revoke all on function public.media_authorise(uuid,uuid,text,uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.media_authorise(uuid,uuid,text,uuid,boolean,text) to service_role;
-- Release an upload reservation only if Storage confirms it has no object.
create function public.discard_failed_media(actor uuid, asset uuid) returns void
 language sql security definer set search_path='' as $$
 delete from app_private.media m where m.id=asset and m.owner_id=actor and m.status='pending'
  and not app_private.media_object_exists(m.owner_id,m.id)
$$;
revoke all on function public.discard_failed_media(uuid,uuid) from public,anon,authenticated;
grant execute on function public.discard_failed_media(uuid,uuid) to service_role;

create function public.finish_media_upload(actor uuid,asset uuid,session_claim text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(actor::text,0));
 if not app_private.has_active_session(actor,session_claim) then return false; end if;
 perform set_config('request.jwt.claim.sub',actor::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',actor,'session_id',session_claim)::text,true);
 update app_private.media m set upload_ready=true where m.id=asset and m.owner_id=actor and m.status='pending'
  and app_private.my_band() in ('adult','junior') and (select photos from app_private.admission)
  and app_private.media_subject_allowed(m.kind,m.subject,actor,true)
  and app_private.media_object_exists(actor,asset);
 return found;
end $$;

revoke all on function public.finish_media_upload(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.finish_media_upload(uuid,uuid,text) to service_role;

create function public.media_items(purpose text,source_id uuid) returns setof uuid language sql stable security definer set search_path='' as $$
 select m.id from app_private.media m
 where case when purpose='queue' then m.status='pending' and public.can_moderate() and app_private.media_readable(m,true)
  else m.kind=purpose and m.subject=source_id and app_private.media_readable(m,false) end
 order by m.rights_at desc limit 12
$$;
create function public.moderate_media(asset uuid,approve boolean,reason_text text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.can_moderate() then raise exception 'Moderator required'; end if;
 update app_private.media set status=case when approve then 'approved' else 'removed' end,
  reviewed_by=auth.uid(),reviewed_at=now() where id=asset and owner_id<>auth.uid()
  and (status='pending' or (status='approved' and approve is false))
  and (approve is false or (upload_ready and app_private.media_object_exists(owner_id,id)));
 if not found then raise exception 'Check media status'; end if;
 insert into app_private.decisions(actor,subject,action,reason) values(auth.uid(),asset,'media '||approve::text,reason_text);
end $$;
revoke all on function public.media_items(text,uuid),public.moderate_media(uuid,boolean,text) from public,anon;
grant execute on function public.media_items(text,uuid),public.moderate_media(uuid,boolean,text) to authenticated;

-- A photo can be flagged without exposing a storage path or owner identifier.
create function public.flag_media(asset uuid) returns void language plpgsql security definer set search_path='' as $$
declare m app_private.media;
begin
 select * into strict m from app_private.media where id=asset and status='approved' for update;
 if not exists(select from public.media_items(m.kind,m.subject) i where i=asset) then raise exception 'Photo unavailable';end if;
 update app_private.media set status='pending' where id=asset;
 insert into app_private.decisions(actor,subject,action,reason) values(auth.uid(),asset,'flag photo','Confidential photo report');
end $$;
revoke all on function public.flag_media(uuid) from public,anon;
grant execute on function public.flag_media(uuid) to authenticated;

-- Official records belong to fixtures. Account deletion clears attribution, not
-- fixture attachments. The bucket never grants a client a raw object or signed URL.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('official-fixture-photos','official-fixture-photos',false,5242880,array['image/jpeg'])
 on conflict(id) do nothing;
do $$
begin
 perform 1 from storage.buckets where id='official-fixture-photos' and name=id
  and public is false and file_size_limit=5242880 and allowed_mime_types=array['image/jpeg'] for share;
 if not found then raise exception 'Incompatible official fixture photo bucket'; end if;
end $$;
create policy "Official photos use checked delivery" on storage.objects as restrictive
 for all to anon,authenticated using(bucket_id<>'official-fixture-photos')
 with check(bucket_id<>'official-fixture-photos');

create table app_private.fixture_attachments (
 id uuid primary key,
 fixture_id uuid not null references public.club_events(id) on delete restrict,
 uploaded_by uuid references auth.users(id) on delete set null,
 state text not null default 'draft' check(state in ('draft','published','withdrawn')),
 upload_ready boolean not null default false,
 created_at timestamptz not null default now()
);
create index fixture_attachments_fixture_idx on app_private.fixture_attachments(fixture_id);
create table app_private.fixture_attachment_history (
 id bigint generated always as identity primary key,
 asset_id uuid not null references app_private.fixture_attachments(id),
 actor uuid references auth.users(id) on delete set null,
 action text not null check(action in ('published','replaced','withdrawn','privacy_review')),
 replacement uuid,
 reason text not null check(length(btrim(reason)) between 5 and 500),
 recorded_at timestamptz not null default now()
);
alter table app_private.fixture_attachments enable row level security;
alter table app_private.fixture_attachment_history enable row level security;
revoke all on app_private.fixture_attachments,app_private.fixture_attachment_history from public,anon,authenticated;

-- Preserve existing references under the controlled candidate. Any correction
-- needs separate review, including when a historical image contains personal data.
create function app_private.freeze_legacy_fixture_photos() returns trigger
language plpgsql set search_path='' as $$
begin
 if auth.uid() is not null and
  (case when tg_op='INSERT' then coalesce(cardinality(new.scoresheet_urls),0)>0
   else new.scoresheet_urls is distinct from old.scoresheet_urls end) then
  raise exception 'Legacy fixture attachments require operator review' using errcode='42501';
 end if;
 return new;
end $$;
create trigger preserve_fixture_attachments before insert or update of scoresheet_urls on public.club_events
 for each row execute function app_private.freeze_legacy_fixture_photos();

create function app_private.fixture_photo_exists(fixture uuid,asset uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from storage.objects where bucket_id='official-fixture-photos'
  and name=$1::text||'/'||$2::text||'.jpg')
$$;
create function app_private.can_read_fixture_photo(asset app_private.fixture_attachments) returns boolean
language sql stable security definer set search_path='' as $$
 select app_private.my_band()='adult' and asset.state<>'withdrawn' and asset.upload_ready
  and app_private.fixture_photo_exists(asset.fixture_id,asset.id)
  and (public.can_edit_fixture_report_links(asset.fixture_id)
   or (asset.state='published' and public.fixture_has_official_result(asset.fixture_id)))
$$;
revoke all on function app_private.fixture_photo_exists(uuid,uuid),
 app_private.can_read_fixture_photo(app_private.fixture_attachments) from public,anon,authenticated;

create function public.official_attachment_items(fixture uuid) returns table(id uuid,state text)
language sql stable security definer set search_path='' as $$
 select a.id,a.state from app_private.fixture_attachments a
 where a.fixture_id=fixture and app_private.can_read_fixture_photo(a)
 order by a.created_at,a.id
$$;
revoke all on function public.official_attachment_items(uuid) from public,anon;
grant execute on function public.official_attachment_items(uuid) to authenticated;

create function public.official_attachment_access(actor uuid,asset uuid,fixture uuid,operation text,session_claim text)
returns text language plpgsql security definer set search_path='' as $$
declare row app_private.fixture_attachments;
begin
 if not app_private.has_active_session(actor,session_claim) then return null; end if;
 perform set_config('request.jwt.claim.sub',actor::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',actor,'session_id',session_claim)::text,true);
 if app_private.my_band()<>'adult' then return null; end if;
 if operation in ('reserve','complete') then
  perform pg_advisory_xact_lock(hashtextextended(actor::text,0));
  perform 1 from public.club_events where id=fixture and event_type='match' for update;
  if not found or not public.can_edit_fixture_report_links(fixture)
    or exists(select from app_private.accounts where uid=actor and media_deletion_started_at is not null) then return null; end if;
  if operation='reserve' then
   if (select count(*) from app_private.fixture_attachments where fixture_id=fixture and state in ('draft','published'))>=12
     or (select count(*) from app_private.fixture_attachments where uploaded_by=actor and created_at>now()-interval '1 day')>=24
     then return null; end if;
   insert into app_private.fixture_attachments(id,fixture_id,uploaded_by) values(asset,fixture,actor);
  else
   update app_private.fixture_attachments a set upload_ready=true where a.id=asset and a.fixture_id=fixture
    and a.uploaded_by=actor and a.state='draft' and app_private.fixture_photo_exists(fixture,asset);
   if not found then return null; end if;
  end if;
  return fixture::text||'/'||asset::text||'.jpg';
 end if;
 if operation is distinct from 'read' then return null; end if;
 select * into row from app_private.fixture_attachments a where a.id=asset;
 if not found or not app_private.can_read_fixture_photo(row) then return null; end if;
 return row.fixture_id::text||'/'||row.id::text||'.jpg';
end $$;
create function public.discard_failed_official_attachment(actor uuid,asset uuid) returns void
language sql security definer set search_path='' as $$
 delete from app_private.fixture_attachments a where a.id=asset and a.uploaded_by=actor and a.state='draft'
 and not app_private.fixture_photo_exists(a.fixture_id,a.id)
$$;
revoke all on function public.official_attachment_access(uuid,uuid,uuid,text,text),
 public.discard_failed_official_attachment(uuid,uuid) from public,anon,authenticated;
grant execute on function public.official_attachment_access(uuid,uuid,uuid,text,text),
 public.discard_failed_official_attachment(uuid,uuid) to service_role;

create function public.decide_official_attachment(fixture uuid,asset uuid,action text,reason_text text,replaces uuid default null)
returns void language plpgsql security definer set search_path='' as $$
declare row app_private.fixture_attachments;
begin
 perform 1 from public.club_events where id=fixture and event_type='match' for update;
 if not found or app_private.my_band()<>'adult' or not public.can_edit_fixture_report_links(fixture)
   or action is null or action not in ('publish','withdraw') then
  raise exception 'Fixture attachment decision unavailable' using errcode='42501';
 end if;
 if length(btrim(coalesce(reason_text,''))) not between 5 and 500 then
  raise exception 'A review reason is required';
 end if;
 select * into strict row from app_private.fixture_attachments a where a.id=asset and a.fixture_id=fixture for update;
 if action='publish' then
  if row.state<>'draft' or not row.upload_ready or not app_private.fixture_photo_exists(fixture,asset)
    or exists(select from app_private.accounts where uid=row.uploaded_by and media_deletion_started_at is not null)
    or not public.fixture_has_official_result(fixture) then raise exception 'Publish the official result and check the draft'; end if;
  if replaces is not null then
   update app_private.fixture_attachments a set state='withdrawn'
    where a.id=replaces and a.fixture_id=fixture and a.state='published';
   if not found then raise exception 'Replacement target is unavailable'; end if;
   insert into app_private.fixture_attachment_history(asset_id,actor,action,replacement,reason)
    values(replaces,auth.uid(),'replaced',asset,btrim(reason_text));
  end if;
  update app_private.fixture_attachments a set state='published' where a.id=asset;
  insert into app_private.fixture_attachment_history(asset_id,actor,action,reason)
   values(asset,auth.uid(),'published',btrim(reason_text));
 else
  if replaces is not null or row.state='withdrawn' then raise exception 'Attachment already withdrawn or unavailable'; end if;
  update app_private.fixture_attachments a set state='withdrawn' where a.id=asset;
  insert into app_private.fixture_attachment_history(asset_id,actor,action,reason)
   values(asset,auth.uid(),'withdrawn',btrim(reason_text));
 end if;
end $$;
revoke all on function public.decide_official_attachment(uuid,uuid,text,text,uuid) from public,anon;
grant execute on function public.decide_official_attachment(uuid,uuid,text,text,uuid) to authenticated;

-- Freeze only after the existing protected-fixture check. The account remains
-- able to retry self-deletion through Auth, but cannot start new media writes.
create function public.freeze_account_media_for_deletion(actor uuid,session_claim text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if not app_private.has_active_session(actor,session_claim) then return false; end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text,0));
 update app_private.accounts set media_deletion_started_at=coalesce(media_deletion_started_at,now()) where uid=actor;
 if not found then return false; end if;
 -- Keep the official bytes attached to their fixture. Pause any affected
 -- published attachment pending review of personal information in the image.
 update app_private.fixture_attachments set state='draft' where uploaded_by=actor and state='published';
 insert into app_private.fixture_attachment_history(asset_id,actor,action,reason)
 select a.id,actor,'privacy_review','Review image for personal information following account deletion'
 from app_private.fixture_attachments a where a.uploaded_by=actor
  and not exists(select from app_private.fixture_attachment_history h
   where h.asset_id=a.id and h.actor=$1 and h.action='privacy_review');
 return not exists(select from app_private.media where owner_id=actor and not upload_ready
  and rights_at>now()-interval '10 minutes');
end $$;
revoke all on function public.freeze_account_media_for_deletion(uuid,text) from public,anon,authenticated;
grant execute on function public.freeze_account_media_for_deletion(uuid,text) to service_role;


-- Stop older self-deletion endpoints from bypassing checked media cleanup.
create function app_private.require_account_media_cleanup() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if exists(select from app_private.accounts where uid=old.id and media_deletion_started_at is null)
  or exists(select from storage.objects where bucket_id='reviewed-photos'
    and split_part(name,'/',1)=old.id::text) then
  raise exception 'Complete checked account media cleanup first' using errcode='42501';
 end if;
 return old;
end $$;
revoke all on function app_private.require_account_media_cleanup() from public,anon,authenticated;
create trigger require_account_media_cleanup before delete on auth.users
 for each row execute function app_private.require_account_media_cleanup();
