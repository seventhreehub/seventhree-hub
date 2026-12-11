alter table public.featured_posts drop constraint featured_posts_check1;
alter table public.featured_posts add constraint featured_posts_publish_requirements
check (status <> 'published' or (reviewed and publish_at is not null and char_length(btrim(description)) > 0
    and char_length(btrim(attribution)) > 0
    and case format
      when 'article' then jsonb_array_length(article) > 0
      when 'youtube' then coalesce(source_url ~ '^https://www\.youtube\.com/(watch\?v=|shorts/|live/)[A-Za-z0-9_-]{11}$', false)
      when 'instagram' then coalesce(source_url ~ '^https://www\.instagram\.com/(reel|p)/[A-Za-z0-9_-]{3,40}/$', false)
      else source_url is not null
    end
  ));

create or replace function featured_private.prepare_post() returns trigger
language plpgsql set search_path = '' as $$
declare block jsonb;
begin
  if jsonb_typeof(new.article) <> 'array' or pg_column_size(new.article) > 65000 then
    raise exception 'Article must be a list of blocks under 65 KB';
  end if;
  new.media_paths := array_remove(array[new.cover_path], null);
  for block in select * from jsonb_array_elements(new.article) loop
    if jsonb_typeof(block) <> 'object' or coalesce(block->>'type','') not in ('heading','paragraph','link','photo')
      or char_length(btrim(coalesce(block->>'text',''))) > 5000
      or (block->>'type'<>'photo' and char_length(btrim(coalesce(block->>'text','')))=0)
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
