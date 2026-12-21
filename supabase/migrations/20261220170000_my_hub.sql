-- Private journal only. Never writes competition data or identifies a rider by name.
begin;
create table app_private.hub_records (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 track uuid not null references public.clubs(id) on delete cascade,
 day date not null check(isfinite(day)),
 kind text not null check(kind in ('raced','trained','spectated','standing','flying','four')),
 ms integer, method text, context text, note text check(length(note)<=240),
 revision integer not null default 1,
 check(case when kind in ('raced','trained','spectated')
   then ms is null and method is null and context is null and note is null
   else ms is not null and ms>0 and method is not null and method in ('manual','electronic','video')
     and context is not null and context in ('training','competition') end)
);
create unique index hub_visit on app_private.hub_records(owner_id,track,day,kind) where ms is null;
create index hub_history on app_private.hub_records(owner_id,day);
create index hub_club on app_private.hub_records(track);
alter table app_private.hub_records enable row level security;
revoke all on app_private.hub_records from public,anon,authenticated;

create function public.my_hub(expected_user uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if actor is null or actor is distinct from expected_user or app_private.my_band() is distinct from 'adult'
 then raise insufficient_privilege; end if;
 return jsonb_build_object('owner',actor,
 'records',coalesce((select jsonb_agg(to_jsonb(r)-'owner_id' order by day desc,id)
 from app_private.hub_records r where owner_id=actor),'[]'),
 'results',coalesce((select jsonb_agg(jsonb_build_object(
   'meeting',m.id,'competition',e.name,'season',e.season,'points',s.points,
   'day',case when f.event_timezone is not null then (f.event_timestamp at time zone f.event_timezone)::date end,
   'track',case when btrim(f.venue)<>'' and btrim(f.venue)=btrim(t.track_address) then t.id end))
 from public.championship_entry_members link
 join public.championship_categories c on c.id=link.category_id and c.format='individual'
 join public.championship_editions e on e.id=link.edition_id and e.status in ('published','completed')
 join public.championship_meetings m on m.category_id=c.id and m.status='scheduled'
 join public.club_events f on f.id=m.event_id and f.is_live is not true
 left join public.clubs t on t.id=f.club_id
 join lateral (select id from public.championship_result_revisions
   where meeting_id=m.id order by revision desc limit 1) v on true
 join public.championship_result_rows s on s.result_id=v.id and s.entry_id=link.entry_id and s.outcome='finished'
 where link.user_id=actor and (select count(*) from public.championship_entry_members l where l.entry_id=link.entry_id)=1
 and (select count(*) from public.championship_entry_members l where l.category_id=c.id and l.user_id=actor)=1),'[]'));
end $$;

create function public.save_my_hub(expected_user uuid,item jsonb,remove_item boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); rid uuid; d date; t uuid;
begin
 if actor is null or actor is distinct from expected_user or app_private.my_band() is distinct from 'adult'
 then raise insufficient_privilege; end if;
 rid:=(item->>'id')::uuid;
 if remove_item then
  delete from app_private.hub_records where owner_id=actor and id=rid and revision=(item->>'revision')::int;
 else
  d:=(item->>'day')::date;
  t:=(item->>'track')::uuid;
  if (item->>'day') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or not exists(
   select 1 from public.clubs where id=t and nullif(btrim(track_address),'') is not null
   and d<=(now() at time zone coalesce(track_timezone,'UTC'))::date)
  then raise exception 'Check track and visit date'; end if;
  if rid is null then
   insert into app_private.hub_records(owner_id,track,day,kind,ms,method,context,note)
   values(actor,t,d,item->>'kind',(item->>'ms')::int,item->>'method',item->>'context',item->>'note');
  else
   update app_private.hub_records set track=t,day=d,kind=item->>'kind',ms=(item->>'ms')::int,
    method=item->>'method',context=item->>'context',note=item->>'note',revision=revision+1
   where id=rid and owner_id=actor and revision=(item->>'revision')::int;
  end if;
 end if;
 if not found then raise exception 'Record unavailable or changed'; end if;
end $$;
revoke all on function public.my_hub(uuid),public.save_my_hub(uuid,jsonb,boolean) from public,anon;
grant execute on function public.my_hub(uuid),public.save_my_hub(uuid,jsonb,boolean) to authenticated;
commit;
