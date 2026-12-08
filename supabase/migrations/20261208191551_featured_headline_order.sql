-- One selected headline, then the editor’s order for all other eligible posts.
create or replace function featured_private.read_page(post_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  with settings as (
    select enabled,youtube_enabled,instagram_enabled from public.featured_settings
  ), eligible as (
    select p.* from public.featured_posts p
    where (select enabled from settings)
      and featured_private.current_post(p.status, p.publish_at, p.expires_at)
      and (post_id is null or p.id = post_id)
  ), headline as (
    select id from eligible where is_headline
    order by headline_at desc nulls last,publish_at desc,id limit 1
  ), projected as (
    select p.id,p.title,p.description,p.format,p.source_url,p.attribution,p.cover_path,p.cover_alt,p.publish_at,
      case when post_id is null then null else p.article end as article,
      c.id as club_id,c.name as club_name,
      e.id as match_id,e.title as match_name,
      l.id as league_id,l.name as league_name,
      coalesce(p.id = (select id from headline), false) as is_headline,p.display_order
    from eligible p
    left join public.clubs c on c.id = p.club_id
    left join public.club_events e on e.id = p.match_id and e.event_type = 'match'
    left join public.leagues l on l.id = p.league_id
  )
  select jsonb_build_object(
    'settings', (select to_jsonb(settings) from settings),
    'posts', coalesce((select jsonb_agg(to_jsonb(projected) - 'display_order'
       order by is_headline desc,
       display_order,publish_at desc,id)
       from projected), '[]'::jsonb)
  );
$$;
