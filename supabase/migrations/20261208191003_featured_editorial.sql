begin;

alter table public.admin_grants drop constraint admin_grants_permission_check;
alter table public.admin_grants add constraint admin_grants_permission_check check (
  permission in ('manage_fixtures','manage_standings','post_news','moderate_content',
    'manage_members','manage_clubs','send_notifications','manage_featured_content')
  and (permission <> 'manage_featured_content' or scope_type = 'global')
);

create schema if not exists featured_private;
grant usage on schema featured_private to anon, authenticated;

create table public.featured_settings (
  id boolean primary key default true check (id),
  enabled boolean not null default false,
  youtube_enabled boolean not null default false,
  instagram_enabled boolean not null default false
);
insert into public.featured_settings default values;

create table public.featured_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 140),
  description text not null default '' check (char_length(description) <= 400),
  category text not null check (category in ('highlights','interviews','match-reports','championships','heritage','news','other')),
  format text not null check (format in ('article','youtube','instagram','external')),
  source_url text check (source_url ~ '^https://[A-Za-z0-9][A-Za-z0-9.-]*\.[A-Za-z]{2,}([/?#][^[:space:]\\]*)?$' and char_length(source_url) <= 2048),
  attribution text not null default '' check (char_length(attribution) <= 160),
  cover_path text check (cover_path ~ '^[a-f0-9-]+\.(png|jpeg|webp)$'),
  cover_alt text not null default '' check (char_length(cover_alt) <= 180),
  article jsonb not null default '[]'::jsonb,
  media_paths text[] not null default '{}',
  club_id uuid references public.clubs(id) on delete set null,
  match_id uuid references public.club_events(id) on delete set null,
  league_id uuid references public.leagues(id) on delete set null,
  display_order integer not null default 0 check (display_order between 0 and 99999),
  is_headline boolean not null default false,
  headline_at timestamptz,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  publish_at timestamptz,
  expires_at timestamptz,
  reviewed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (expires_at is null or publish_at is null or expires_at > publish_at),
  check (status <> 'published' or (reviewed and publish_at is not null and char_length(btrim(description)) > 0
    and char_length(btrim(attribution)) > 0 and (cover_path is null or char_length(btrim(cover_alt)) > 0)
    and case format
      when 'article' then jsonb_array_length(article) > 0
      when 'youtube' then coalesce(source_url ~ '^https://www\.youtube\.com/(watch\?v=|shorts/|live/)[A-Za-z0-9_-]{11}$', false)
      when 'instagram' then coalesce(source_url ~ '^https://www\.instagram\.com/(reel|p)/[A-Za-z0-9_-]{3,40}/$', false)
      else source_url is not null
    end
  ))
);
create index featured_posts_publication_idx on public.featured_posts (publish_at, display_order) where status = 'published';
create index featured_posts_media_idx on public.featured_posts using gin (media_paths);
create index featured_posts_club_idx on public.featured_posts (club_id) where club_id is not null;
create index featured_posts_match_idx on public.featured_posts (match_id) where match_id is not null;
create index featured_posts_league_idx on public.featured_posts (league_id) where league_id is not null;

alter table public.featured_settings enable row level security;
alter table public.featured_posts enable row level security;
revoke all on public.featured_settings, public.featured_posts from public, anon, authenticated;
grant select on public.featured_settings to authenticated;
grant update (enabled, youtube_enabled, instagram_enabled) on public.featured_settings to authenticated;
grant select on public.featured_posts to authenticated;
grant insert (title,description,category,format,source_url,attribution,cover_path,cover_alt,article,club_id,match_id,
  league_id,display_order,is_headline,status,publish_at,expires_at,reviewed)
  on public.featured_posts to authenticated;
grant update (title,description,category,format,source_url,attribution,cover_path,cover_alt,article,club_id,match_id,
  league_id,display_order,is_headline,status,publish_at,expires_at,reviewed)
  on public.featured_posts to authenticated;

create policy "Global admins read Featured settings" on public.featured_settings for select to authenticated
  using ((select public.is_app_admin()));
create policy "Global admins change Featured settings" on public.featured_settings for update to authenticated
  using ((select public.is_app_admin())) with check ((select public.is_app_admin()));
create policy "Featured editors read all posts" on public.featured_posts for select to authenticated
  using ((select public.has_permission('manage_featured_content')));
create policy "Featured editors create posts" on public.featured_posts for insert to authenticated
  with check ((select public.has_permission('manage_featured_content')));
create policy "Featured editors change posts" on public.featured_posts for update to authenticated
  using ((select public.has_permission('manage_featured_content')))
  with check ((select public.has_permission('manage_featured_content')));

create function featured_private.prepare_post() returns trigger
language plpgsql set search_path = '' as $$
declare block jsonb;
begin
  if jsonb_typeof(new.article) <> 'array' or pg_column_size(new.article) > 65000 then
    raise exception 'Article must be a list of blocks under 65 KB';
  end if;
  new.media_paths := array_remove(array[new.cover_path], null);
  for block in select * from jsonb_array_elements(new.article) loop
    if jsonb_typeof(block) <> 'object' or coalesce(block->>'type','') not in ('heading','paragraph','link','photo')
      or char_length(btrim(coalesce(block->>'text',''))) not between 1 and 5000
      or (block->>'type' = 'link' and (char_length(coalesce(block->>'url','')) > 2048 or
        coalesce(block->>'url','') !~ '^https://[A-Za-z0-9][A-Za-z0-9.-]*\.[A-Za-z]{2,}([/?#][^[:space:]\\]*)?$'))
      or (block->>'type' = 'photo' and coalesce(block->>'path','') !~ '^[a-f0-9-]+\.(png|jpeg|webp)$')
    then raise exception 'Invalid article block'; end if;
    if block->>'type' = 'photo' then
      new.media_paths := array_append(new.media_paths, block->>'path');
    end if;
  end loop;
  if tg_op = 'INSERT' or new.is_headline is distinct from old.is_headline
    or (new.is_headline and new.status = 'published' and old.status <> 'published') then
    new.headline_at := case when new.is_headline then clock_timestamp() end;
  end if;
  new.updated_at := clock_timestamp();
  return new;
end;
$$;
create trigger prepare_featured_post before insert or update on public.featured_posts
  for each row execute function featured_private.prepare_post();

create function featured_private.audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  action_name text;
  details text;
begin
  if actor is null then return new; end if;
  if tg_table_name = 'featured_posts' then
    action_name := 'update_featured';
    if tg_op = 'INSERT' then
      action_name := 'create_featured';
    elsif new.status is distinct from old.status then
      action_name := 'featured_' || new.status;
    elsif new.is_headline is distinct from old.is_headline then
      action_name := 'featured_headline';
    elsif new.display_order is distinct from old.display_order then
      action_name := 'featured_reorder';
    end if;
    details := format('%s [%s; order %s; headline %s; publication %s; expiry %s]',
      new.title, new.status, new.display_order, new.is_headline, new.publish_at, new.expires_at);
    insert into public.audit_logs (actor_id,actor_name,action,entity_type,entity_id,details)
    values (actor, coalesce((select full_name from public.profiles where id = actor), 'Member'),
      action_name,'featured_post',new.id::text,details);
  else
    insert into public.audit_logs (actor_id,actor_name,action,entity_type,entity_id,details)
    values (actor, coalesce((select full_name from public.profiles where id = actor), 'Member'),
      'featured_settings','featured_settings',null,
      format('Featured %s; YouTube %s; Instagram %s', new.enabled, new.youtube_enabled, new.instagram_enabled));
  end if;
  return new;
end;
$$;
revoke execute on function featured_private.audit() from public, anon, authenticated;
create trigger audit_featured_post after insert or update on public.featured_posts
  for each row execute function featured_private.audit();
create trigger audit_featured_settings after update on public.featured_settings
  for each row execute function featured_private.audit();

create function featured_private.current_post(status text, publish_at timestamptz, expires_at timestamptz)
returns boolean language sql stable set search_path = '' as $$
  select status = 'published' and publish_at <= statement_timestamp()
    and (expires_at is null or expires_at > statement_timestamp());
$$;

-- Public projection excludes internal category, workflow and audit fields even for signed-in readers.
create function featured_private.read_page(post_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  with settings as (
    select enabled,youtube_enabled,instagram_enabled from public.featured_settings
  ), eligible as (
    select p.* from public.featured_posts p
    where (select enabled from settings)
      and featured_private.current_post(p.status, p.publish_at, p.expires_at)
      and (post_id is null or p.id = post_id)
  ), projected as (
    select p.id,p.title,p.description,p.format,p.source_url,p.attribution,p.cover_path,p.cover_alt,p.publish_at,
      case when post_id is null then null else p.article end as article,
      c.id as club_id,c.name as club_name,
      e.id as match_id,e.title as match_name,
      l.id as league_id,l.name as league_name,
      p.is_headline,p.headline_at,p.display_order
    from eligible p
    left join public.clubs c on c.id = p.club_id
    left join public.club_events e on e.id = p.match_id and e.event_type = 'match'
    left join public.leagues l on l.id = p.league_id
  )
  select jsonb_build_object(
    'settings', (select to_jsonb(settings) from settings),
    'posts', coalesce((select jsonb_agg(to_jsonb(projected) - 'headline_at' - 'display_order'
       order by is_headline desc,
       case when is_headline then headline_at end desc nulls last,
       display_order,publish_at desc,id)
       from projected), '[]'::jsonb)
  );
$$;
revoke execute on function featured_private.read_page(uuid) from public;
grant execute on function featured_private.read_page(uuid) to anon, authenticated;
create function public.featured_page(post_id uuid default null)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select featured_private.read_page(post_id);
$$;
revoke execute on function public.featured_page(uuid) from public;
grant execute on function public.featured_page(uuid) to anon, authenticated;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('featured-media','featured-media',false,5242880,array['image/jpeg','image/png','image/webp']);

create function featured_private.is_public_media(p_path text)
returns boolean language sql stable security definer set search_path = '' as $$
  select (select enabled from public.featured_settings) and exists (
    select 1 from public.featured_posts p where p.media_paths @> array[p_path]
      and featured_private.current_post(p.status,p.publish_at,p.expires_at)
  );
$$;
revoke execute on function featured_private.is_public_media(text) from public;
grant execute on function featured_private.is_public_media(text) to anon, authenticated;

create policy "Read currently published Featured photos" on storage.objects for select to anon, authenticated
  using (bucket_id = 'featured-media' and featured_private.is_public_media(name));
create policy "Featured editors read photos" on storage.objects for select to authenticated
  using (bucket_id = 'featured-media' and (select public.has_permission('manage_featured_content')));
create policy "Featured editors upload photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'featured-media' and name ~ '^[a-f0-9-]+\.(png|jpeg|webp)$'
    and (select public.has_permission('manage_featured_content')));

commit;
