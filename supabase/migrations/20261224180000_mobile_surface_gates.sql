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
commit;
