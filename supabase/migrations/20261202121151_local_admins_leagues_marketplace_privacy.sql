-- =====================================================================
-- Leagues table, Local Admin permissions, member removal,
-- marketplace contact privacy, suggestion dismissal
-- =====================================================================

-- ---------- 0. leaders must be APPROVED members ----------
create or replace function public.has_club_role(target_club uuid, required_roles public.user_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid())
      and club_id = target_club
      and status = 'approved'
      and roles && required_roles
  );
$$;

-- ---------- 1. leagues (editable list instead of a fixed list in the app) ----------
create table if not exists public.leagues (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 80),
  standings_group text not null check (standings_group in ('North & Scotland','Midlands','South & Eastern','National','International','Other')),
  region text check (region in ('Eastern','International','Midlands','North & Scotland','South & South Wales')),
  in_standings boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.leagues enable row level security;

insert into public.leagues (name, standings_group, region, in_standings) values
  ('North & Scotland League',   'North & Scotland', 'North & Scotland',    true),
  ('Northern Fours',            'North & Scotland', 'North & Scotland',    true),
  ('Northern KO Cup',           'North & Scotland', 'North & Scotland',    false),
  ('Midlands League',           'Midlands',         'Midlands',            true),
  ('Midlands Fours',            'Midlands',         'Midlands',            true),
  ('South & Eastern League',    'South & Eastern',  'Eastern',             true),
  ('South & South Wales League','South & Eastern',  'South & South Wales', true),
  ('CS Cup',                    'National',         null,                  false),
  ('British Club Championship', 'National',         null,                  true),
  ('British Individual',        'National',         null,                  false),
  ('International / Test Match','International',    'International',       false),
  ('Friendly / Challenge',      'Other',            null,                  false)
on conflict (name) do nothing;

-- ---------- 2. Local Admin grants ----------
create table if not exists public.admin_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  permission text not null check (permission in
    ('manage_fixtures','manage_standings','post_news','moderate_content','manage_members','manage_clubs','send_notifications')),
  scope_type text not null check (scope_type in ('global','region','league','club')),
  scope_value text,
  note text,
  granted_by uuid references auth.users(id) on delete set null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  check ((scope_type = 'global' and scope_value is null) or (scope_type <> 'global' and scope_value is not null))
);
create unique index if not exists admin_grants_active_unique
  on public.admin_grants (user_id, permission, scope_type, coalesce(scope_value, ''))
  where revoked_at is null;
create index if not exists admin_grants_user_idx on public.admin_grants (user_id) where revoked_at is null;
alter table public.admin_grants enable row level security;

create policy "Read own grants or admin reads all"
  on public.admin_grants for select to authenticated
  using ((select auth.uid()) = user_id or public.is_app_admin());
create policy "Only global admins grant"
  on public.admin_grants for insert to authenticated
  with check (public.is_app_admin() and granted_by = (select auth.uid()));
create policy "Only global admins change grants"
  on public.admin_grants for update to authenticated
  using (public.is_app_admin()) with check (public.is_app_admin());
create policy "Only global admins delete grants"
  on public.admin_grants for delete to authenticated
  using (public.is_app_admin());

-- One function answers "can this person do this here?"
create or replace function public.has_permission(p_perm text, p_club uuid default null, p_league text default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_app_admin() or exists (
    select 1 from public.admin_grants g
    where g.user_id = (select auth.uid())
      and g.permission = p_perm
      and g.revoked_at is null
      and (
        g.scope_type = 'global'
        or (g.scope_type = 'club' and p_club is not null and g.scope_value = p_club::text)
        or (g.scope_type = 'league' and p_league is not null and g.scope_value = p_league)
        or (g.scope_type = 'region' and (
              (p_club is not null and g.scope_value = (select c.region from public.clubs c where c.id = p_club))
           or (p_league is not null and g.scope_value = (select l.region from public.leagues l where l.name = p_league))
        ))
      )
  );
$$;

create or replace function public.can_moderate()
returns boolean language sql stable security definer set search_path = ''
as $$ select public.has_permission('moderate_content', null, null); $$;

create or replace function public.can_create_league(p_region text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select public.is_app_admin() or exists (
    select 1 from public.admin_grants g
    where g.user_id = (select auth.uid()) and g.permission = 'manage_standings' and g.revoked_at is null
      and (g.scope_type = 'global' or (g.scope_type = 'region' and p_region is not null and g.scope_value = p_region))
  );
$$;

revoke execute on function public.has_permission(text, uuid, text) from public, anon;
revoke execute on function public.can_moderate() from public, anon;
revoke execute on function public.can_create_league(text) from public, anon;
grant execute on function public.has_permission(text, uuid, text) to authenticated;
grant execute on function public.can_moderate() to authenticated;
grant execute on function public.can_create_league(text) to authenticated;

grant select on public.admin_grants to authenticated;
grant insert, update, delete on public.admin_grants to authenticated;
grant select on public.admin_grants to service_role;
grant select on public.leagues to anon, authenticated;
grant insert, update, delete on public.leagues to authenticated;

create policy "Anyone can read leagues"
  on public.leagues for select to anon, authenticated using (true);
create policy "Admins and delegated admins create leagues"
  on public.leagues for insert to authenticated
  with check (created_by = (select auth.uid()) and public.can_create_league(region));
create policy "Only global admins edit leagues"
  on public.leagues for update to authenticated
  using (public.is_app_admin()) with check (public.is_app_admin());
create policy "Only global admins delete leagues"
  on public.leagues for delete to authenticated
  using (public.is_app_admin());

-- ---------- 3. Fixtures / standings / clubs / news / moderation use the grants ----------
drop policy if exists "Secretaries & Managers manage own club events" on public.club_events;
drop policy if exists "Creators or admins delete club events" on public.club_events;
drop policy if exists "Leaders create club events" on public.club_events;
drop policy if exists "Leaders update club events" on public.club_events;

create policy "Create events"
  on public.club_events for insert to authenticated
  with check (
    public.is_app_admin()
    or public.has_permission('manage_fixtures', club_id, competition)
    or (club_id is not null and public.has_club_role(club_id, array['club_secretary','manager']::public.user_role[]))
  );
create policy "Update events"
  on public.club_events for update to authenticated
  using (
    public.is_app_admin() or created_by = (select auth.uid()) or (select auth.uid()) = any(scorekeeper_ids)
    or public.has_permission('manage_fixtures', club_id, competition)
    or (club_id is not null and public.has_club_role(club_id, array['club_secretary','manager']::public.user_role[]))
  )
  with check (
    public.is_app_admin() or created_by = (select auth.uid()) or (select auth.uid()) = any(scorekeeper_ids)
    or public.has_permission('manage_fixtures', club_id, competition)
    or (club_id is not null and public.has_club_role(club_id, array['club_secretary','manager']::public.user_role[]))
  );
create policy "Delete events"
  on public.club_events for delete to authenticated
  using (
    public.is_app_admin() or created_by = (select auth.uid())
    or public.has_permission('manage_fixtures', club_id, competition)
  );
create policy "Delegated admins view events in scope"
  on public.club_events for select to authenticated
  using (public.has_permission('manage_fixtures', club_id, competition));

drop policy if exists "Regional and global admins manage standings" on public.league_standings;
create policy "Add standings" on public.league_standings for insert to authenticated
  with check (public.has_permission('manage_standings', null, league_name));
create policy "Edit standings" on public.league_standings for update to authenticated
  using (public.has_permission('manage_standings', null, league_name))
  with check (public.has_permission('manage_standings', null, league_name));
create policy "Delete standings" on public.league_standings for delete to authenticated
  using (public.has_permission('manage_standings', null, league_name));

drop policy if exists "Club secretaries update own club contact" on public.clubs;
drop policy if exists "Secretaries, Managers & Admins update clubs" on public.clubs;
create policy "Club leaders and delegated admins update clubs"
  on public.clubs for update to authenticated
  using (public.has_permission('manage_clubs', id, null) or public.has_club_role(id, array['club_secretary','manager']::public.user_role[]))
  with check (public.has_permission('manage_clubs', id, null) or public.has_club_role(id, array['club_secretary','manager']::public.user_role[]));

drop policy if exists "Regional and global admins post news" on public.news_posts;
drop policy if exists "Authors or global admins delete news" on public.news_posts;
create policy "Post news"
  on public.news_posts for insert to authenticated
  with check ((select auth.uid()) = author_id and public.has_permission('post_news', null, null));
create policy "Delete news"
  on public.news_posts for delete to authenticated
  using (public.is_app_admin() or ((select auth.uid()) = author_id and public.has_permission('post_news', null, null)));
drop function if exists public.is_regional_or_app_admin();

-- announcements by delegated admins
create policy "Delegated admins post announcements"
  on public.club_announcements for insert to authenticated
  with check ((select auth.uid()) = author_id and public.has_permission('send_notifications', club_id, null));
create policy "Delegated admins read announcements"
  on public.club_announcements for select to authenticated
  using (public.has_permission('send_notifications', club_id, null));

-- moderation
drop policy if exists "Authors or admins delete posts" on public.discussion_posts;
create policy "Authors or moderators delete posts"
  on public.discussion_posts for delete to authenticated
  using ((select auth.uid()) = author_id or public.can_moderate());
drop policy if exists "Authors or admins delete threads" on public.discussion_threads;
create policy "Authors or moderators delete threads"
  on public.discussion_threads for delete to authenticated
  using ((select auth.uid()) = author_id or public.can_moderate());

drop policy if exists "Authors or admins delete listing comments" on public.marketplace_comments;
create policy "Authors or moderators delete listing comments"
  on public.marketplace_comments for delete to authenticated
  using ((select auth.uid()) = author_id or public.can_moderate());

drop policy if exists "Sellers and admins can delete listings" on public.marketplace_listings;
drop policy if exists "Sellers delete own listings" on public.marketplace_listings;
create policy "Sellers or moderators delete listings"
  on public.marketplace_listings for delete to authenticated
  using ((select auth.uid()) = seller_id or public.can_moderate());
-- tidy duplicate policies
drop policy if exists "Authenticated users create listings" on public.marketplace_listings;
drop policy if exists "Public read marketplace listings" on public.marketplace_listings;

drop policy if exists "Admins read reports" on public.content_reports;
drop policy if exists "Admins resolve reports" on public.content_reports;
create policy "Moderators read reports"
  on public.content_reports for select to authenticated using (public.can_moderate());
create policy "Moderators resolve reports"
  on public.content_reports for update to authenticated
  using (public.can_moderate()) with check (public.can_moderate());

-- ---------- 4. Membership rules + safe removal ----------
drop policy if exists "Secretaries, Managers & Admins manage club roles" on public.user_roles;
drop policy if exists "Users can leave basic memberships" on public.user_roles;

create policy "Leaders and delegated admins update memberships"
  on public.user_roles for update to authenticated
  using (
    public.is_app_admin()
    or public.has_permission('manage_members', club_id, null)
    or (public.has_club_role(club_id, array['club_secretary']::public.user_role[])
        and not (roles && array['club_secretary','admin']::public.user_role[]))
    or (public.has_club_role(club_id, array['manager']::public.user_role[])
        and not (roles && array['club_secretary','manager','admin']::public.user_role[]))
  )
  with check (
    public.is_app_admin()
    or (public.has_permission('manage_members', club_id, null)
        and roles <@ array['rider','volunteer','spectator','manager','club_secretary']::public.user_role[])
    or (public.has_club_role(club_id, array['club_secretary']::public.user_role[])
        and roles <@ array['rider','volunteer','spectator','manager']::public.user_role[])
    or (public.has_club_role(club_id, array['manager']::public.user_role[])
        and roles <@ array['rider','volunteer','spectator']::public.user_role[])
  );

create policy "Leave, decline requests, or admin remove"
  on public.user_roles for delete to authenticated
  using (
    public.is_app_admin()
    or ((select auth.uid()) = user_id and not (roles && array['club_secretary','manager']::public.user_role[]))
    or (status = 'pending' and (
          public.has_permission('manage_members', club_id, null)
          or public.has_club_role(club_id, array['club_secretary','manager']::public.user_role[])))
  );

create or replace function public.remove_club_member(p_membership_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m record;
  caller uuid := (select auth.uid());
  caller_name text;
  can_all boolean;
  is_secretary boolean;
  secretary_count int;
begin
  if caller is null then raise exception 'Please sign in.'; end if;
  select * into m from public.user_roles where id = p_membership_id;
  if not found then raise exception 'That membership no longer exists.'; end if;
  if m.club_id is null then raise exception 'This is not a club membership.'; end if;
  if m.user_id = caller then raise exception 'Use Leave Club to remove yourself.'; end if;

  can_all := public.is_app_admin() or public.has_permission('manage_members', m.club_id, null);
  is_secretary := public.has_club_role(m.club_id, array['club_secretary']::public.user_role[]);
  if not (can_all or is_secretary) then
    raise exception 'Only the club secretary can remove members.';
  end if;
  if 'admin' = any(m.roles) and not public.is_app_admin() then
    raise exception 'That member cannot be removed.';
  end if;
  if 'club_secretary' = any(m.roles) then
    if not can_all then raise exception 'Only an administrator can remove a club secretary.'; end if;
    select count(*) into secretary_count from public.user_roles
      where club_id = m.club_id and status = 'approved' and 'club_secretary' = any(roles);
    if secretary_count <= 1 and not public.is_app_admin() then
      raise exception 'A club must keep at least one secretary. Ask a global administrator.';
    end if;
  end if;

  delete from public.user_roles where id = m.id;
  select full_name into caller_name from public.profiles where id = caller;
  insert into public.audit_logs (actor_id, actor_name, action, entity_type, entity_id, details)
  values (caller, coalesce(caller_name, 'Admin'), 'remove_member', 'club_membership', m.id::text,
          'Removed user ' || m.user_id::text || ' from club ' || m.club_id::text);
end;
$$;
revoke execute on function public.remove_club_member(uuid) from public, anon;
grant execute on function public.remove_club_member(uuid) to authenticated;

-- ---------- 5. Marketplace: members-only comments, private contact box ----------
drop function if exists public.get_seller_email(uuid);

drop policy if exists "Public read marketplace comments" on public.marketplace_comments;
create policy "Members read marketplace comments"
  on public.marketplace_comments for select to authenticated using (true);
revoke select on public.marketplace_comments from anon;

create table if not exists public.listing_contacts (
  listing_id uuid primary key references public.marketplace_listings(id) on delete cascade,
  seller_id uuid not null references auth.users(id) on delete cascade,
  contact text not null check (char_length(contact) between 1 and 300),
  created_at timestamptz not null default now()
);
alter table public.listing_contacts enable row level security;
create policy "Members read listing contacts"
  on public.listing_contacts for select to authenticated using (true);
create policy "Sellers add own listing contact"
  on public.listing_contacts for insert to authenticated
  with check ((select auth.uid()) = seller_id
    and exists (select 1 from public.marketplace_listings l where l.id = listing_id and l.seller_id = (select auth.uid())));
create policy "Sellers update own listing contact"
  on public.listing_contacts for update to authenticated
  using ((select auth.uid()) = seller_id) with check ((select auth.uid()) = seller_id);
create policy "Sellers or moderators delete listing contact"
  on public.listing_contacts for delete to authenticated
  using ((select auth.uid()) = seller_id or public.can_moderate());
grant select, insert, update, delete on public.listing_contacts to authenticated;

create or replace function public.block_contact_details_in_listing()
returns trigger
language plpgsql
set search_path = ''
as $$
declare t text := coalesce(new.title, '') || ' ' || coalesce(new.description, '');
begin
  if t ~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}'
     or t ~ '(^|[^0-9])(\+[0-9]{1,3}|0)[0-9][0-9 ().-]{8,13}[0-9]' then
    raise exception 'Please put phone numbers and email addresses in the Contact details box, not in the title or description. Contact details are only shown to signed-in members.';
  end if;
  return new;
end;
$$;
drop trigger if exists marketplace_listings_no_contact_details on public.marketplace_listings;
create trigger marketplace_listings_no_contact_details
  before insert or update of title, description on public.marketplace_listings
  for each row execute function public.block_contact_details_in_listing();

alter table public.profiles add column if not exists notify_marketplace boolean default true;

-- ---------- 6. Suggestions: dismiss but keep ----------
alter table public.app_suggestions
  add column if not exists status text not null default 'open' check (status in ('open','dismissed')),
  add column if not exists dismissed_at timestamptz,
  add column if not exists dismissed_by uuid references auth.users(id) on delete set null;
alter table public.app_suggestions drop constraint if exists app_suggestions_message_len;
alter table public.app_suggestions add constraint app_suggestions_message_len check (char_length(message) <= 2000);

drop policy if exists "Admins view suggestions" on public.app_suggestions;
create policy "Global admins view suggestions"
  on public.app_suggestions for select to authenticated using (public.is_app_admin());
create policy "Global admins dismiss suggestions"
  on public.app_suggestions for update to authenticated
  using (public.is_app_admin()) with check (public.is_app_admin());
grant update (status, dismissed_at, dismissed_by) on public.app_suggestions to authenticated;