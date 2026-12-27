-- Apply before the 1.0 reviewer client. Preserve existing rows and administrative read controls.
begin;
drop policy if exists "Authenticated users insert audit logs" on public.audit_logs;
revoke insert,update,delete,truncate on public.audit_logs from public,anon,authenticated;
create policy "Server audit only" on public.audit_logs as restrictive for insert to anon,authenticated with check(false);

create function app_private.audit_mobile_change() returns trigger
language plpgsql security definer set search_path='' as $$
declare
 actor uuid := auth.uid();
 row_id text;
 kind text;
 verb text;
begin
 if actor is null or tg_table_schema <> 'public' then return null; end if;
 if tg_op='DELETE' then row_id:=old.id::text; else row_id:=new.id::text; end if;
 if tg_op='UPDATE' and new is not distinct from old then return null; end if;
 kind:=case tg_table_name
   when 'clubs' then 'club' when 'leagues' then 'league' when 'news_posts' then 'news_post'
   when 'club_events' then 'club_event' when 'league_standings' then 'league_standings'
   when 'discussion_threads' then 'discussion_thread' when 'marketplace_listings' then 'marketplace_listing'
   when 'app_suggestions' then 'app_suggestion' end;
 if kind is null then raise exception 'Unsupported audit target'; end if;
 verb:=case tg_op when 'DELETE' then 'delete_' when 'INSERT' then 'create_' else 'edit_' end || kind;
 if kind='club_event' then
   if tg_op='DELETE' then
     if old.event_type <> 'match' then return null; end if;
     verb:='delete_fixture';
   elsif new.event_type <> 'match' then return null;
   elsif tg_op='INSERT' then verb:='create_match';
   elsif old.scorekeeper_ids is distinct from new.scorekeeper_ids then verb:='change_scorekeepers';
   elsif old.score_revision is distinct from new.score_revision then return null; -- separate scoring ledger
   else verb:='edit_fixture'; end if;
 elsif kind='club' then verb:='update_fixture_timezone_default';
 elsif kind='league_standings' then verb:='update_standings';
 elsif kind='app_suggestion' then verb:='update_suggestion';
 end if;
 insert into public.audit_logs(actor_id,actor_name,action,entity_type,entity_id,details)
 values(actor,'Authenticated member',verb,kind,row_id,tg_op);
 return null;
end $$;
revoke all on function app_private.audit_mobile_change() from public,anon,authenticated;
do $audit$
declare t text;
begin
 foreach t in array array['leagues','news_posts','club_events','league_standings','marketplace_listings','discussion_threads'] loop
   execute format('create trigger audit_mobile after insert or update or delete on public.%I for each row execute function app_private.audit_mobile_change()',t);
 end loop;
end $audit$;
create trigger audit_mobile after update of track_timezone on public.clubs
 for each row when(old.track_timezone is distinct from new.track_timezone) execute function app_private.audit_mobile_change();
create trigger audit_mobile after update on public.app_suggestions for each row execute function app_private.audit_mobile_change();
commit;
