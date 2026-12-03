begin;

-- There is no reliable owner for an already shared token. Its next successful
-- registration will recover delivery for the account active on the device.
lock table public.profiles in share row exclusive mode;
update public.profiles
set expo_push_token = null
where expo_push_token in (
  select expo_push_token
  from public.profiles
  where expo_push_token is not null
  group by expo_push_token
  having count(*) > 1
);

create unique index profiles_expo_push_token_unique
  on public.profiles (expo_push_token)
  where expo_push_token is not null;

create schema if not exists app_private;
revoke all on schema app_private from public, anon;
grant usage on schema app_private to authenticated;

create function app_private.set_device_push_binding(
  p_user_id uuid,
  p_token text,
  p_register boolean
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null or caller is distinct from p_user_id then
    raise exception 'Push registration requires the current account' using errcode = '42501';
  end if;
  if p_token is null or length(p_token) > 256
    or p_token !~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$'
    or p_register is null then
    raise exception 'Invalid push registration' using errcode = '22023';
  end if;

  -- Serialize transfers and releases, including simultaneous account switches.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('seventhreehub.device_push_binding'), 0);

  if not p_register then
    update public.profiles set expo_push_token = null
    where id = caller and expo_push_token = p_token;
    return true;
  end if;

  perform 1 from public.profiles where id = caller for update;
  if not found then
    return false;
  end if;

  update public.profiles set expo_push_token = null
  where expo_push_token = p_token and id <> caller;
  update public.profiles set expo_push_token = p_token
  where id = caller and expo_push_token is distinct from p_token;
  return true;
end;
$$;

revoke all on function app_private.set_device_push_binding(uuid, text, boolean) from public, anon, authenticated;
grant execute on function app_private.set_device_push_binding(uuid, text, boolean) to authenticated;

create function public.set_device_push_binding(p_user_id uuid, p_token text, p_register boolean)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select app_private.set_device_push_binding(p_user_id, p_token, p_register);
$$;

revoke all on function public.set_device_push_binding(uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.set_device_push_binding(uuid, text, boolean) to authenticated;

commit;
