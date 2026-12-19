-- Outbound browser links only. No HTTP fetch or change to secure documents.
create function public.is_ordinary_website_url(address text) returns boolean
language sql immutable strict set search_path='' as $$
  select length(address)<=2048 and address ~* '^https?://'
    and address ~* '^https?://([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}([/?#][^[:space:]\\]*)?$'
    and address !~ '[[:cntrl:]]'
    and substring(address from '^[^:]+://([^/?#]+)') !~* '(^|\.)(localhost|local|internal|test|invalid|example)$'
    and length(substring(address from '^[^:]+://([^/?#]+)'))<=253
    and address !~ '%(?![a-fA-F0-9]{2})';
$$;
revoke execute on function public.is_ordinary_website_url(text) from public;
grant execute on function public.is_ordinary_website_url(text) to authenticated,service_role;
alter table public.fixture_report_links drop constraint fixture_report_links_url_check,
  add constraint fixture_report_links_url_check check(public.is_ordinary_website_url(url));
alter table public.featured_posts drop constraint featured_posts_source_url_check,
  add constraint featured_posts_source_url_check check(source_url is null or
    (public.is_ordinary_website_url(source_url) and (format not in ('youtube','instagram') or source_url ~ '^https://')));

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
      or (block->>'type' = 'link' and not public.is_ordinary_website_url(coalesce(block->>'url','')))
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
