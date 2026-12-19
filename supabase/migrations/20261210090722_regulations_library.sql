-- Preserve the permission added by the earlier Featured migration.
alter table public.admin_grants drop constraint admin_grants_permission_check;
alter table public.admin_grants add constraint admin_grants_permission_check check (
  permission in ('manage_fixtures','manage_standings','post_news','moderate_content',
    'manage_members','manage_clubs','send_notifications','manage_featured_content','manage_regulations')
  and (permission not in ('manage_featured_content','manage_regulations') or scope_type='global')
);

create table public.regulation_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 1 and 180),
  description text check(length(description)<=800),
  issuer text not null check (length(btrim(issuer)) between 1 and 150),
  country_code text check (country_code ~ '^[A-Z]{2}$'),
  region text check(length(region)<=120),
  category text not null check(category in ('rules','supplementary_rules','guidance','amendment','entry_form','supporting_document')),
  version text not null check (length(btrim(version)) between 1 and 80),
  published_on date,
  effective_on date,
  source_url text not null check (public.is_public_source_url(source_url)),
  verified_on date,
  status text not null default 'draft' check(status in ('draft','current','superseded','archived')),
  supersedes_id uuid references public.regulation_documents(id) on delete restrict,
  updated_at timestamptz not null default now(),
  check (status='draft' or verified_on is not null),
  check (supersedes_id is distinct from id)
);
create unique index regulation_version_idx on public.regulation_documents(lower(issuer),lower(title),coalesce(country_code,''),coalesce(lower(region),''),lower(version));
create index regulations_public_idx on public.regulation_documents(status,country_code,title);
create index regulation_superseded_idx on public.regulation_documents(supersedes_id) where supersedes_id is not null;

create table public.league_regulations (
  league_id uuid not null references public.leagues(id) on delete cascade,
  regulation_id uuid not null references public.regulation_documents(id) on delete restrict,
  primary key(league_id, regulation_id)
);
create index league_regulations_document_idx on public.league_regulations(regulation_id);

alter table public.regulation_documents enable row level security;
alter table public.league_regulations enable row level security;
revoke all on public.regulation_documents,public.league_regulations from public,anon,authenticated;
grant select on public.regulation_documents,public.league_regulations to anon,authenticated;
grant insert(title,description,issuer,country_code,region,category,version,published_on,effective_on,source_url,verified_on,status,supersedes_id),
      update(title,description,issuer,country_code,region,category,version,published_on,effective_on,source_url,verified_on,status,supersedes_id)
  on public.regulation_documents to authenticated;
grant insert,delete on public.league_regulations to authenticated;

create policy "Public current and historical rules" on public.regulation_documents for select to anon,authenticated
using (status in ('current','superseded'));
create policy "Rules editors read drafts and archives" on public.regulation_documents for select to authenticated
using ((select public.has_permission('manage_regulations')));
create policy "Rules editors add documents" on public.regulation_documents for insert to authenticated
with check ((select public.has_permission('manage_regulations')));
create policy "Rules editors maintain documents" on public.regulation_documents for update to authenticated
using ((select public.has_permission('manage_regulations'))) with check ((select public.has_permission('manage_regulations')));
create policy "Read associations to visible rules and leagues" on public.league_regulations for select to anon,authenticated
using (exists(select from public.regulation_documents d where d.id=regulation_id)
   and exists(select from public.leagues l where l.id=league_id));
create policy "Rules editors associate a league" on public.league_regulations for insert to authenticated
with check ((select public.has_permission('manage_regulations')));
create policy "Rules editors remove a league association" on public.league_regulations for delete to authenticated
using ((select public.has_permission('manage_regulations')));

create schema if not exists competition_private;
revoke all on schema competition_private from public,anon,authenticated;
grant usage on schema competition_private to authenticated;
create function competition_private.touch_regulation() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_op='UPDATE' and new.source_url is distinct from old.source_url and new.verified_on is not null
     and new.verified_on is not distinct from old.verified_on then
    raise exception 'Clear the old verification when changing a draft source';
  end if;
  if tg_op='UPDATE' and old.status in ('current','superseded','archived') and
     (new.title,new.issuer,new.country_code,new.region,new.version,new.source_url,new.supersedes_id)
       is distinct from (old.title,old.issuer,old.country_code,old.region,old.version,old.source_url,old.supersedes_id) then
    raise exception 'Published rule versions are preserved. Create a new draft.';
  end if;
  if new.supersedes_id is not null and not exists(
    select from public.regulation_documents d where d.id=new.supersedes_id and d.status<>'draft'
  ) then raise exception 'Select a previously published version'; end if;
  if new.verified_on > current_date then raise exception 'Verification date cannot be in the future'; end if;
  new.updated_at:=clock_timestamp();
  return new;
end;
$$;
create trigger touch_regulation before insert or update on public.regulation_documents for each row execute function competition_private.touch_regulation();

create function competition_private.audit_competition_resource() returns trigger
language plpgsql security definer set search_path='' as $$
declare row_json jsonb := case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end;
        actor uuid := (select auth.uid());
begin
  if actor is null then return null; end if;
  insert into public.audit_logs(actor_id,actor_name,action,entity_type,entity_id,details)
  values (actor,coalesce((select p.full_name from public.profiles p where p.id=actor),'Admin'),
    lower(tg_op)||'_'||tg_table_name,tg_table_name,
    coalesce(row_json->>'id',row_json->>'regulation_id'),coalesce(row_json->>'status',row_json->>'league_id',tg_op));
  return null;
end;
$$;
revoke execute on function competition_private.audit_competition_resource() from public,anon,authenticated;
create trigger audit_regulation_document after insert or update on public.regulation_documents
for each row execute function competition_private.audit_competition_resource();
create trigger audit_league_regulation after insert or delete on public.league_regulations
for each row execute function competition_private.audit_competition_resource();
