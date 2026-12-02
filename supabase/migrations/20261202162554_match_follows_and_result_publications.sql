-- Following a public match does not confer club membership or editing rights.
create table public.match_follows (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid not null references public.club_events(id) on delete cascade,
  notify_results boolean not null default false,
  created_at timestamptz not null default now(),
  primary key(user_id,event_id)
);
create index match_follows_result_idx on public.match_follows(event_id) where notify_results;
alter table public.match_follows enable row level security;
revoke all on public.match_follows from public,anon,authenticated,service_role;
grant select,delete on public.match_follows to authenticated;
grant insert(user_id,event_id,notify_results),update(notify_results) on public.match_follows to authenticated;
grant select on public.match_follows to service_role;
create policy "Read own match follows" on public.match_follows for select to authenticated using ((select auth.uid())=user_id);
create policy "Follow a public match" on public.match_follows for insert to authenticated with check ((select auth.uid())=user_id and exists(select 1 from public.club_events e where e.id=event_id and e.event_type='match'));
create policy "Update own result preference" on public.match_follows for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "Unfollow own match" on public.match_follows for delete to authenticated using ((select auth.uid())=user_id);

-- A server-owned outbox records one result publication per match.
-- Live scores, report-only edits and repeated final saves do not create extra alerts.
create table public.match_result_publications (
  event_id uuid primary key references public.club_events(id) on delete cascade,
  published_by uuid references auth.users(id) on delete set null,
  published_at timestamptz not null default now(),
  claimed_at timestamptz
);
alter table public.match_result_publications enable row level security;
revoke all on public.match_result_publications from public,anon,authenticated,service_role;
grant select on public.match_result_publications to service_role;
grant update(claimed_at) on public.match_result_publications to service_role;
create function public.record_match_result_publication() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if (select auth.uid()) is not null and new.event_type='match' and not coalesce(new.is_live,false)
 and (nullif(btrim(new.result_summary),'') is not null or (case when jsonb_typeof(new.individual_scores)='array' then jsonb_array_length(new.individual_scores)>0 else false end))
 and (coalesce(old.is_live,false) or new.result_summary is distinct from old.result_summary or new.individual_scores is distinct from old.individual_scores) then
   insert into public.match_result_publications(event_id,published_by)
   values(new.id,(select auth.uid())) on conflict(event_id) do nothing;
 end if;
 return new;
end;
$$;
revoke execute on function public.record_match_result_publication() from public,anon,authenticated,service_role;
create trigger record_match_result_publication after update of is_live,result_summary,individual_scores on public.club_events
for each row execute function public.record_match_result_publication();
-- Server-only lookup, with current opt-in and block checks. No push tokens exposed to clients.
create function public.match_result_push_tokens(p_event_id uuid)
returns table(token text)
language sql stable security invoker set search_path='' as $$
 select distinct p.expo_push_token as token
 from public.match_follows f join public.profiles p on p.id=f.user_id
 join public.match_result_publications r on r.event_id=f.event_id
 where f.event_id=p_event_id and f.notify_results and f.created_at<=r.published_at
 and p.expo_push_token is not null
 and not exists(select 1 from public.user_blocks b where (b.blocker_id=f.user_id and b.blocked_id=r.published_by) or (b.blocker_id=r.published_by and b.blocked_id=f.user_id))
 order by token;
$$;
revoke execute on function public.match_result_push_tokens(uuid) from public,anon,authenticated;
grant execute on function public.match_result_push_tokens(uuid) to service_role;
