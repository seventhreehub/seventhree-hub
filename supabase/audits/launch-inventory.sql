-- Read-only inventory. Run on each project separately before the live cleanup.
begin transaction read only;

-- A label is a review lead and does not establish that a row is test data.
with protected_events as (
  select count(*) as event_rows,
         count(*) filter (where event_type = 'match') as fixtures,
         md5(coalesce(string_agg(to_jsonb(event)::text, E'\n' order by id), '')) as snapshot,
         count(*) filter (where created_by is not null) as events_with_a_creator,
         count(*) filter (where cardinality(scorekeeper_ids) > 0) as events_with_scorekeepers,
         count(*) filter (where cardinality(scoresheet_urls) > 0) as events_with_scoresheets
  from public.club_events as event
), accounts as (
  select count(*) as total,
         count(*) filter (where lower(email) like '%@example.test') as reserved_test_addresses
  from auth.users
), content as (
  select 'forum threads' as area, title as text from public.discussion_threads
  union all select 'forum posts', body from public.discussion_posts
  union all select 'marketplace listings', title from public.marketplace_listings
  union all select 'marketplace comments', body from public.marketplace_comments
  union all select 'news', title from public.news_posts
  union all select 'club announcements', title from public.club_announcements
  union all select 'suggestions', message from public.app_suggestions
), content_counts as (
  select area, count(*) as total,
         count(*) filter (where text ~* '^[[:space:]]*(test|demo|phase 3 test)([[:space:]_:-]|$)') as review_leads
  from content
  group by area
), bucket_counts as (
  select bucket.id, bucket.public, count(objects.id) as objects
  from storage.buckets as bucket
  left join storage.objects as objects on objects.bucket_id = bucket.id
  where bucket.id in ('discussion-photos', 'club-logos')
  group by bucket.id, bucket.public
)
select jsonb_build_object(
  'protected_events', (select to_jsonb(protected_events) from protected_events),
  'accounts', (select to_jsonb(accounts) from accounts),
  'content', (select coalesce(jsonb_agg(content_counts order by area), '[]') from content_counts),
  'storage', (select coalesce(jsonb_agg(bucket_counts order by id), '[]') from bucket_counts)
) as launch_inventory;

rollback;
