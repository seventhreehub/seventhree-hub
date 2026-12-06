begin;

-- A deliberately narrow text safeguard for member-authored discussion and marketplace
-- content. It does not inspect images, score sheets, official news, reports or private
-- contact fields. Keep moderation/reporting in place for material this filter misses.
create function public.check_community_text(value text)
returns void
language plpgsql
immutable
security invoker
set search_path = ''
as $$
declare
  cleaned text;
begin
  -- Match whole terms rather than substrings of club names, places or equipment.
  -- Fold compatibility characters and remove zero-width formatting before matching.
  cleaned := lower(translate(normalize(coalesce(value, ''), NFKC),
    U&'\200B\200C\200D\2060\FEFF', ''));
  if cleaned ~ '\m(fuck(s|ed|ing|er|ers)?|motherfuck(er|ers|ing)|shit(s|ty)?|cunt(s)?)\M'
    or cleaned ~ '\m(kill[[:space:][:punct:]]+yourself|go[[:space:][:punct:]]+die)\M'
  then
    raise exception 'Please reword this text before posting.'
      using errcode = '23514', constraint = 'community_text_safety';
  end if;
end;
$$;

revoke all on function public.check_community_text(text) from public, anon, authenticated;
grant execute on function public.check_community_text(text) to authenticated, service_role;

create function public.guard_community_text()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  field_name text;
  candidate text;
  previous jsonb;
begin
  if tg_op = 'UPDATE' then
    previous := to_jsonb(old);
  end if;
  foreach field_name in array tg_argv loop
    candidate := to_jsonb(new) ->> field_name;
    -- Do not block an unrelated edit to legacy content.
    if tg_op = 'INSERT' or candidate is distinct from previous ->> field_name then
      perform public.check_community_text(candidate);
    end if;
  end loop;
  return new;
end;
$$;

revoke all on function public.guard_community_text() from public, anon, authenticated;

create trigger guard_discussion_title
before insert or update of title on public.discussion_threads
for each row execute function public.guard_community_text('title');

create trigger guard_discussion_body
before insert or update of body on public.discussion_posts
for each row execute function public.guard_community_text('body');

create trigger guard_marketplace_listing_text
before insert or update of title, description, price on public.marketplace_listings
for each row execute function public.guard_community_text('title', 'description', 'price');

create trigger guard_marketplace_comment_text
before insert or update of body on public.marketplace_comments
for each row execute function public.guard_community_text('body');

-- Create the thread and its first post in one transaction. Normal role permissions,
-- row-level security and the existing private photo trigger still apply.
create function public.create_discussion_with_first_post(
  p_channel_id uuid, p_title text, p_body text, p_image_url text default null
)
returns setof public.discussion_threads
language plpgsql
security invoker
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  thread_row public.discussion_threads;
begin
  if actor is null then
    raise exception 'Sign in to start a discussion.' using errcode = '42501';
  end if;
  if nullif(btrim(p_title), '') is null or nullif(btrim(p_body), '') is null then
    raise exception 'Enter a title and first post.' using errcode = '23514';
  end if;
  insert into public.discussion_threads(channel_id, author_id, title)
  values (p_channel_id, actor, btrim(p_title))
  returning * into thread_row;

  insert into public.discussion_posts(thread_id, author_id, body, image_url)
  values (thread_row.id, actor, btrim(p_body), p_image_url);

  return next thread_row;
end;
$$;

revoke all on function public.create_discussion_with_first_post(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.create_discussion_with_first_post(uuid, text, text, text) to authenticated;

commit;
