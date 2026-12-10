-- External sources are opened in the browser. No fetch, embeds or imports.
create function public.is_public_source_url(p_url text) returns boolean
language sql immutable strict set search_path='' as $$
  select length(p_url) <= 2048
    and p_url ~* '^https://([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}([/?#][^[:space:]\\]*)?$'
    and p_url !~ '[[:cntrl:]]'
    and split_part(split_part(split_part(substr(p_url,9),'/',1),'?',1),'#',1)
      !~* '(^|\.)(localhost|local|internal|test|invalid|example)$';
$$;

create table public.fixture_report_links (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.club_events(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 180),
  publisher text not null check (length(btrim(publisher)) between 1 and 100),
  url text not null check (public.is_public_source_url(url)),
  description text check (length(description) <= 400),
  published_on date,
  content_type text not null default 'match_report' check (content_type in ('match_report','preview','draw','results','announcement','video','article')),
  created_at timestamptz not null default now(),
  unique(event_id,url)
);
alter table public.fixture_report_links enable row level security;
revoke all on public.fixture_report_links from public,anon,authenticated;
grant select on public.fixture_report_links to anon,authenticated;
grant insert(event_id,title,publisher,url,description,published_on,content_type),
  update(title,publisher,url,description,published_on,content_type), delete
  on public.fixture_report_links to authenticated;

-- Read the parent through its existing fixture policies.
create policy "Read links on visible fixtures" on public.fixture_report_links for select to anon,authenticated
using (exists (select from public.club_events e where e.id=event_id and e.event_type='match'));

create function public.can_edit_fixture_report_links(p_event_id uuid) returns boolean
language sql stable security invoker set search_path='' as $$
  select (select auth.uid()) is not null and exists (
    select from public.club_events e where e.id=p_event_id and e.event_type='match'
    and (public.has_permission('manage_fixtures',e.club_id,e.competition)
         or public.has_club_role(e.club_id,array['club_secretary','manager']::public.user_role[]))
  );
$$;
revoke execute on function public.can_edit_fixture_report_links(uuid) from public,anon;
grant execute on function public.can_edit_fixture_report_links(uuid) to authenticated;
create policy "Fixture editors add report links" on public.fixture_report_links for insert to authenticated
with check (public.can_edit_fixture_report_links(event_id));
create policy "Fixture editors edit report links" on public.fixture_report_links for update to authenticated
using (public.can_edit_fixture_report_links(event_id)) with check (public.can_edit_fixture_report_links(event_id));
create policy "Fixture editors remove report links" on public.fixture_report_links for delete to authenticated
using (public.can_edit_fixture_report_links(event_id));

create function public.audit_fixture_report_link() returns trigger
language plpgsql security definer set search_path='' as $$
declare item uuid; event uuid; actor uuid := (select auth.uid());
begin
  if actor is null then return null; end if;
  if tg_op='DELETE' then item:=old.id; event:=old.event_id;
  else item:=new.id; event:=new.event_id; end if;
  insert into public.audit_logs(actor_id,actor_name,action,entity_type,entity_id,details)
  values (actor,coalesce((select p.full_name from public.profiles p where p.id=actor),'Admin'),
    lower(tg_op)||'_fixture_report_link','fixture_report_link',item::text,'Fixture '||event::text);
  return null;
end;
$$;
revoke execute on function public.audit_fixture_report_link() from public,anon,authenticated;
create trigger audit_fixture_report_link after insert or update or delete on public.fixture_report_links
for each row execute function public.audit_fixture_report_link();
