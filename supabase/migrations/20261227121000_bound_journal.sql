begin;
create or replace function public.save_my_hub(expected_user uuid,item jsonb,remove_item boolean default false)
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
  then raise exception 'Check track and visit date' using errcode='22007'; end if;
  if rid is null then
   perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor::text,2712));
   if (select count(*) from app_private.hub_records where owner_id=actor)>=5000 then
    raise exception 'Journal capacity reached' using errcode='54000';
   end if;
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
commit;
