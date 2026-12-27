-- 1.0 only. Roll out before clients. Does not change the operator's surface switches.
begin;
alter table app_private.admission add constraint release_one_adults_only check (juniors is false);
create function app_private.surface_enabled(surface text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from app_private.admission a where a.singleton
   and app_private.my_band()='adult' and
   case surface when 'community' then a.community when 'marketplace' then a.marketplace else false end)
$$;
revoke all on function app_private.surface_enabled(text) from public;
grant execute on function app_private.surface_enabled(text) to authenticated,anon;

-- Restrict all operations, even when another policy grants admin access.
do $policy$
declare t text; scope_name text;
begin
 foreach t in array array['discussion_channels','discussion_threads','discussion_posts','thread_reactions',
   'marketplace_listings','marketplace_comments','listing_contacts'] loop
  scope_name:=case when t like 'discussion_%' or t='thread_reactions' then 'community' else 'marketplace' end;
  execute format('alter table public.%I enable row level security',t);
  execute format('create policy "Release surface required" on public.%I as restrictive for all to anon,authenticated
    using ((select app_private.surface_enabled(%L))) with check ((select app_private.surface_enabled(%L)))',
    t,scope_name,scope_name);
 end loop;
end $policy$;

-- Definer media reads cannot rely on the caller's table policies. Keep existing
-- privileged case review and deletion routes separate from ordinary access.
create or replace function app_private.media_subject_allowed(kind text,subject uuid,owner_id uuid,uploading boolean)
returns boolean language sql stable security definer set search_path='' as $$
 select case $1
  when 'profile' then $2=$3 and $3=auth.uid()
  when 'listing' then app_private.surface_enabled('marketplace') and exists(select from public.marketplace_listings l
   where l.id=$2 and l.seller_id=$3 and
   app_private.case_visible('marketplace_listing',l.id) and
   (case when $4 then app_private.my_band()='adult' and $3=auth.uid()
    else app_private.my_band()='adult' or exists(select from public.junior_catalogue() j where j.id=l.id) end))
  when 'thread' then app_private.surface_enabled('community') and exists(select from public.discussion_threads t join public.discussion_channels c on c.id=t.channel_id
   where t.id=$2 and t.author_id=$3 and c.scope='club' and public.is_approved_club_member(c.club_id)
   and app_private.case_visible('forum_thread',t.id) and app_private.marketplace_interaction_allowed(t.author_id)
   and (case when $4 then $3=auth.uid()
    else app_private.my_band()='adult' or exists(select from public.junior_discussion(c.id) j where j.id=t.id) end))
  when 'reply' then app_private.surface_enabled('community') and exists(select from public.discussion_posts p join public.discussion_threads t on t.id=p.thread_id
   join public.discussion_channels c on c.id=t.channel_id
   where p.id=$2 and p.author_id=$3 and c.scope='club' and public.is_approved_club_member(c.club_id)
   and app_private.case_visible('forum_thread',t.id) and app_private.marketplace_interaction_allowed(t.author_id)
   and app_private.case_visible('forum_post',p.id) and app_private.marketplace_interaction_allowed(p.author_id)
   and (case when $4 then $3=auth.uid() and app_private.my_band()='adult'
    else app_private.my_band()='adult' or exists(select from public.junior_discussion(c.id,t.id) j where j.id=p.id) end))
  else false end
$$;
-- A page of authorised asset IDs, never direct object URLs. Edge rechecks every byte request.
create function public.listing_covers(listing_ids uuid[])
returns table(listing_id uuid, asset uuid) language sql stable security definer set search_path='' as $$
 select distinct on (m.subject) m.subject,m.id from app_private.media m
 where cardinality(listing_ids) between 1 and 16 and m.kind='listing' and m.subject=any(listing_ids)
   and app_private.surface_enabled('marketplace') and app_private.media_readable(m,false)
 order by m.subject,m.rights_at desc,m.id
$$;
revoke all on function public.listing_covers(uuid[]) from public,anon;
grant execute on function public.listing_covers(uuid[]) to authenticated;

-- Preserve older references but prohibit attaching unreviewed remote URLs.
create function app_private.lock_listing_photos() returns trigger language plpgsql set search_path='' as $$
begin
 if (case when tg_op='INSERT' then coalesce(cardinality(new.image_urls),0)>0
     else new.image_urls is distinct from old.image_urls end)
 then raise exception 'Use reviewed photos' using errcode='42501'; end if;
 return new;
end $$;
revoke all on function app_private.lock_listing_photos() from public,anon,authenticated;
create trigger reviewed_listing_photos before insert or update of image_urls on public.marketplace_listings
 for each row execute function app_private.lock_listing_photos();

create or replace function public.media_authorise(actor uuid, asset uuid, purpose text, source_id uuid, uploading boolean, session_claim text)
 returns text language plpgsql security definer set search_path='' as $$
declare m app_private.media; moderator boolean; band text:=app_private.band(actor);
begin
 if not app_private.has_active_session(actor,session_claim) or band not in ('adult','junior') or (select photos from app_private.admission) is not true then return null; end if;
 perform set_config('request.jwt.claim.sub',actor::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',actor,'session_id',session_claim)::text,true);
 -- Only an explicit pending-queue request may use moderator access.
 moderator:=purpose is not distinct from 'queue' and public.can_moderate();
 if uploading then
  perform pg_advisory_xact_lock(hashtextextended(actor::text,0));
  if app_private.band(actor) not in ('adult','junior')
    or app_private.media_subject_allowed(purpose,source_id,actor,true) is not true then return null; end if;
  if (select count(*) from app_private.media where owner_id=actor and rights_at>now()-interval '1 day')>=6 then return null; end if;
  insert into app_private.media(id,owner_id,kind,subject) values(asset,actor,purpose,source_id);
  return actor::text||'/'||asset::text||'.jpg';
 end if;
 select * into m from app_private.media where id=asset;
 if not found or (purpose='queue' and (not moderator or m.status<>'pending'))
    or app_private.media_readable(m,moderator) is not true then return null; end if;
 return m.owner_id::text||'/'||asset::text||'.jpg';
end $$;

create or replace function public.review_audience(kind_name text,source_id uuid,approved boolean,reason_text text) returns void
 language plpgsql security definer set search_path='' as $$
declare doc jsonb;
begin
 if not public.can_moderate() then raise exception 'Moderator required'; end if;
 -- Keep removal possible while a feature is suspended.
 if approved and not app_private.surface_enabled(case kind_name
    when 'listing' then 'marketplace' when 'thread' then 'community' when 'post' then 'community' end)
 then raise exception 'Unavailable' using errcode='42501'; end if;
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

create or replace function public.submit_case(kind text,item uuid,category text) returns uuid
language plpgsql security definer set search_path='' as $$
declare target record; media app_private.media; fixture app_private.fixture_attachments; receipt uuid; actor uuid:=auth.uid();
begin
 if app_private.my_band() not in ('adult','junior') or category is null or category not in
 ('Safeguarding concern','Spam or scam','Abusive or offensive','Unsafe or inappropriate','Something else') then
  raise exception 'Report unavailable' using errcode='42501';
 end if;
 -- Deny existence probes before loading a subject. Existing cases, appeals,
 -- support and independent safeguarding review remain available.
 if (kind in ('forum_post','forum_thread') and not app_private.surface_enabled('community'))
    or (kind in ('marketplace_listing','marketplace_comment') and not app_private.surface_enabled('marketplace'))
 then raise exception 'Report unavailable' using errcode='42501'; end if;
 select * into target from app_private.case_target(kind,item);
 if not found or target.subject=actor or not app_private.case_visible(kind,item)
  or (target.subject is not null and not app_private.marketplace_interaction_allowed(target.subject))
  or (target.parent_author is not null and not app_private.marketplace_interaction_allowed(target.parent_author)) then
  raise exception 'Report unavailable' using errcode='42501';
 end if;
 case kind
 when 'community_photo' then
  select * into media from app_private.media where id=item;
  if not coalesce(app_private.media_readable(media,false),false) then raise exception 'Report unavailable' using errcode='42501'; end if;
 when 'official_photo' then
  select * into fixture from app_private.fixture_attachments where id=item;
  if not coalesce(app_private.can_read_fixture_photo(fixture),false) then raise exception 'Report unavailable' using errcode='42501'; end if;
 when 'forum_thread','forum_post' then
  if (target.club is not null and not public.is_approved_club_member(target.club))
   or (kind='forum_post' and not exists(select from public.discussion_posts p where p.id=item and app_private.case_visible('forum_thread',p.thread_id)))
   or (app_private.my_band()='junior' and not exists(
    select from public.discussion_threads t join public.discussion_channels c on c.id=t.channel_id
    where (t.id=item or t.id=(select thread_id from public.discussion_posts where id=item))
    and exists(select from public.junior_discussion(c.id,case when kind='forum_post' then t.id else null end) j where j.id=item)))
  then raise exception 'Report unavailable' using errcode='42501'; end if;
 when 'marketplace_listing','marketplace_comment' then
  if (app_private.my_band()<>'adult' and (kind<>'marketplace_listing' or
     not exists(select from public.junior_catalogue() l where l.id=item)))
   or (kind='marketplace_comment' and not exists(select from public.marketplace_comments m
     where m.id=item and app_private.case_visible('marketplace_listing',m.listing_id)))
  then raise exception 'Report unavailable' using errcode='42501'; end if;
 else raise exception 'Report unavailable' using errcode='42501';
 end case;
 perform pg_advisory_xact_lock(hashtextextended('report:'||actor::text,0));
 if exists(select from public.content_reports where reporter_id=actor and content_type=kind and content_id=item
   and status='open') or (select count(*) from public.content_reports
   where reporter_id=actor and created_at>now()-interval '1 hour')>=12 then
  raise exception 'Report unavailable' using errcode='42501';
 end if;
 insert into public.content_reports(reporter_id,content_type,content_id,reported_user_id,reason)
 values(actor,kind,item,target.subject,category) returning id into receipt;
 insert into app_private.case_routes(report_id,club_id,club_scoped,confidential)
 values(receipt,target.club,target.club is not null,category='Safeguarding concern');
 return receipt;
end $$;

-- Defend against grant drift on independently provisioned targets.
revoke all on function public.media_authorise(uuid,uuid,text,uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.media_authorise(uuid,uuid,text,uuid,boolean,text) to service_role;
revoke all on function public.review_audience(text,uuid,boolean,text),public.submit_case(text,uuid,text) from public,anon;
grant execute on function public.review_audience(text,uuid,boolean,text),public.submit_case(text,uuid,text) to authenticated;
commit;
