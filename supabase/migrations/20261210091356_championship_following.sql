create table public.championship_follows (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  edition_id uuid not null references public.championship_editions(id) on delete restrict,
  notify boolean not null default false,
  created_at timestamptz not null default now(),
  primary key(user_id,edition_id)
);
create index championship_follows_audience_idx on public.championship_follows(edition_id) where notify;
alter table public.championship_follows enable row level security;
revoke all on public.championship_follows from public,anon,authenticated,service_role;
grant select,delete on public.championship_follows to authenticated;
grant insert(edition_id,notify),update(notify) on public.championship_follows to authenticated;
create policy "Read own championship follows" on public.championship_follows for select to authenticated using(user_id=(select auth.uid()));
create policy "Follow a published edition" on public.championship_follows for insert to authenticated
with check(user_id=(select auth.uid()) and exists(select from public.championship_editions e where e.id=edition_id and e.status='published'));
create policy "Manage own championship notifications" on public.championship_follows for update to authenticated
using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy "Unfollow an edition" on public.championship_follows for delete to authenticated using(user_id=(select auth.uid()));

create table public.championship_notifications (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.championship_editions(id) on delete restrict,
  actor_id uuid references auth.users(id) on delete set null,
  kind text not null check(kind in ('result','qualification','schedule','live','winners')),
  source_key text not null,
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  unique(edition_id,kind,source_key)
);
create index championship_notification_dispatch_idx on public.championship_notifications(edition_id,actor_id,created_at) where claimed_at is null;
alter table public.championship_notifications enable row level security;
revoke all on public.championship_notifications from public,anon,authenticated,service_role;
grant select on public.championship_notifications to service_role;
grant update(claimed_at) on public.championship_notifications to service_role;

create function competition_private.queue_championship_notice() returns trigger
language plpgsql security definer set search_path='' as $$
declare change_kind text; change_id text; edition uuid; actor uuid:=(select auth.uid());
begin
  if actor is null then return null; end if;
  if tg_table_name='championship_editions' then
    if new.status<>'completed' or old.status=new.status then return null; end if;
    change_kind:='winners'; change_id:=new.id::text; edition:=new.id;
  elsif tg_table_name='championship_qualifiers' then
    change_kind:='qualification'; change_id:=new.route_id::text; edition:=new.edition_id;
  elsif tg_table_name='championship_result_revisions' then
    change_kind:='result'; change_id:=new.meeting_id::text; edition:=new.edition_id;
  elsif tg_table_name='championship_meetings' then
    if new.status=old.status then return null; end if;
    change_kind:='schedule'; change_id:=new.id::text||':'||new.status; edition:=new.edition_id;
  else
    select m.edition_id into edition from public.championship_meetings m where m.event_id=new.id;
    if edition is null then return null; end if;
    if new.is_live and not old.is_live then
      change_kind:='live'; change_id:=new.id::text;
    elsif new.event_timestamp is distinct from old.event_timestamp or new.venue is distinct from old.venue then
      change_kind:='schedule'; change_id:=new.id::text||':'||md5(coalesce(new.event_timestamp::text,'')||'|'||coalesce(new.venue,''));
    else return null;
    end if;
  end if;
  if exists(select from public.championship_editions c where c.id=edition and c.status in ('published','completed')) then
    insert into public.championship_notifications(edition_id,actor_id,kind,source_key) values(edition,actor,change_kind,change_id)
    on conflict(edition_id,kind,source_key) do nothing;
  end if;
  return null;
end;
$$;
revoke execute on function competition_private.queue_championship_notice() from public,anon,authenticated;
create trigger notify_championship_official_result after insert on public.championship_result_revisions
for each row execute function competition_private.queue_championship_notice();
create trigger notify_championship_qualification after insert on public.championship_qualifiers
for each row execute function competition_private.queue_championship_notice();
create trigger notify_championship_meeting_status after update of status on public.championship_meetings
for each row execute function competition_private.queue_championship_notice();
create trigger notify_championship_winners after update of status on public.championship_editions
for each row execute function competition_private.queue_championship_notice();
create trigger notify_championship_fixture_changes after update of is_live,event_timestamp,venue on public.club_events
for each row execute function competition_private.queue_championship_notice();

-- Narrow service-only lookup. The existing device-binding table supplies the current token.
create function competition_private.championship_notification_tokens(p_notice uuid) returns table(token text)
language sql stable security definer set search_path='' as $$
  select distinct p.expo_push_token from public.championship_notifications n
  join public.championship_follows f on f.edition_id=n.edition_id and f.notify and f.created_at<=n.created_at
  join public.profiles p on p.id=f.user_id
  where n.id=p_notice and p.expo_push_token is not null and f.user_id is distinct from n.actor_id
    and not exists(select from public.user_blocks b where (b.blocker_id=f.user_id and b.blocked_id=n.actor_id)
       or (b.blocked_id=f.user_id and b.blocker_id=n.actor_id))
  order by p.expo_push_token;
$$;
create function public.championship_notification_tokens(p_notice uuid) returns table(token text)
language sql stable security invoker set search_path='' as $$
  select * from competition_private.championship_notification_tokens(p_notice);
$$;
revoke execute on function competition_private.championship_notification_tokens(uuid),
  public.championship_notification_tokens(uuid) from public,anon,authenticated;
grant usage on schema competition_private to service_role;
grant execute on function competition_private.championship_notification_tokens(uuid),
  public.championship_notification_tokens(uuid) to service_role;
