begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('club-discussion-photos', 'club-discussion-photos', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic']);

create policy "Club members read private discussion photos"
on storage.objects for select to authenticated
using (
  bucket_id = 'club-discussion-photos'
  and (
    (select public.is_admin())
    or exists (
      select 1
      from public.user_roles as membership
      where membership.user_id = (select auth.uid())
        and membership.status = 'approved'
        and membership.club_id::text = split_part(storage.filename(name), '.', 1)
    )
  )
);

create policy "Club members upload their own private discussion photos"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'club-discussion-photos'
  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}[.][0-9a-z_]+[.](jpg|jpeg|png|webp|heic)$'
  and split_part(name, '/', 1) = (select auth.uid())::text
  and exists (
    select 1
    from public.discussion_channels as channel
    where channel.scope = 'club'
      and channel.club_id::text = split_part(storage.filename(name), '.', 1)
      and (
        (select public.is_admin())
        or public.is_approved_club_member(channel.club_id)
      )
  )
);

create policy "Members remove their uploaded discussion photos"
on storage.objects for delete to authenticated
using (
  bucket_id = 'club-discussion-photos'
  and split_part(name, '/', 1) = (select auth.uid())::text
);

-- Enforce the bucket and club when writing a post, including clients that used
-- to send a public URL. Existing references are migrated separately through Storage.
create function public.guard_discussion_photo()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  channel_scope text;
  discussion_club_id uuid;
  object_name text;
begin
  if new.image_url is null then
    return new;
  end if;

  select channel.scope, channel.club_id
    into channel_scope, discussion_club_id
  from public.discussion_threads as thread
  join public.discussion_channels as channel on channel.id = thread.channel_id
  where thread.id = new.thread_id;

  if channel_scope = 'club' then
    object_name := substr(new.image_url, length('club-discussion-photos/') + 1);
    if discussion_club_id is null
      or new.image_url !~ '^club-discussion-photos/[0-9a-f-]{36}/[0-9a-f-]{36}[.][0-9a-z_]+[.](jpg|jpeg|png|webp|heic)$'
      or split_part(object_name, '/', 1) is distinct from new.author_id::text
      or split_part(storage.filename(object_name), '.', 1) is distinct from discussion_club_id::text
      or not exists (
        select 1 from storage.objects as photo
        where photo.bucket_id = 'club-discussion-photos' and photo.name = object_name
      )
    then
      raise exception 'Club discussion photos require a private upload for this club'
        using errcode = '23514';
    end if;
  elsif new.image_url like 'club-discussion-photos/%' then
    raise exception 'Private club photos are only for club discussions'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

revoke execute on function public.guard_discussion_photo() from public, anon, authenticated;
create trigger guard_discussion_photo
before insert or update of image_url, thread_id, author_id on public.discussion_posts
for each row execute function public.guard_discussion_photo();

commit;
