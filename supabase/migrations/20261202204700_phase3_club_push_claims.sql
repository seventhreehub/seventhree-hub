begin;

create table public.club_announcement_push_claims (
  announcement_id uuid primary key references public.club_announcements(id) on delete cascade,
  claimed_at timestamptz not null default now()
);
alter table public.club_announcement_push_claims enable row level security;
revoke all on public.club_announcement_push_claims from public, anon, authenticated, service_role;
grant insert on public.club_announcement_push_claims to service_role;

create table public.club_event_push_claims (
  event_id uuid not null references public.club_events(id) on delete cascade,
  club_id uuid not null references public.clubs(id) on delete cascade,
  claimed_at timestamptz not null,
  primary key (event_id, club_id)
);
alter table public.club_event_push_claims enable row level security;
revoke all on public.club_event_push_claims from public, anon, authenticated, service_role;
grant select, insert, update on public.club_event_push_claims to service_role;

-- The Edge Function authorises the requester before invoking this service-only
-- RPC. Record the event marker and claim in one transaction, including for
-- away-club leaders. A duplicate must not update the marker or send a push.
grant update (notification_sent_at) on public.club_events to service_role;
create function public.open_club_event_availability(p_event_id uuid, p_club_id uuid)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  claim_time timestamptz;
begin
  perform 1 from public.club_events as event
    where event.id = p_event_id
      and (event.club_id = p_club_id or p_club_id = any(event.participating_club_ids))
    for update;
  if not found then
    return 'unavailable';
  end if;

  claim_time := clock_timestamp();
  insert into public.club_event_push_claims as claim (event_id, club_id, claimed_at)
    values (p_event_id, p_club_id, claim_time)
    on conflict (event_id, club_id) do update
      set claimed_at = excluded.claimed_at
      where claim.claimed_at <= excluded.claimed_at - interval '15 minutes';
  if not found then
    return 'duplicate';
  end if;

  update public.club_events set notification_sent_at = claim_time where id = p_event_id;
  return 'opened';
end;
$$;
revoke execute on function public.open_club_event_availability(uuid, uuid) from public, anon, authenticated;
grant execute on function public.open_club_event_availability(uuid, uuid) to service_role;

-- Resolve the audience in one join instead of passing a list of member IDs
-- through a URL. Return ordered distinct tokens for stable pagination.
create function public.club_push_tokens(p_club_id uuid, p_caller uuid, p_roles text[])
returns table (token text)
language sql
stable
security invoker
set search_path = ''
as $$
  select distinct profile.expo_push_token
  from public.profiles as profile
  where profile.expo_push_token is not null
    and (
      (p_roles is not null and profile.id = p_caller)
      or exists (
        select 1 from public.user_roles as membership
        where membership.club_id = p_club_id
          and membership.user_id = profile.id
          and membership.status = 'approved'
          and (p_roles is null or membership.roles::text[] && p_roles)
      )
    )
    and case when p_roles is null then profile.notify_events is not false
      else profile.notify_announcements is not false end
  order by profile.expo_push_token;
$$;
revoke execute on function public.club_push_tokens(uuid, uuid, text[]) from public, anon, authenticated;
grant execute on function public.club_push_tokens(uuid, uuid, text[]) to service_role;

commit;
