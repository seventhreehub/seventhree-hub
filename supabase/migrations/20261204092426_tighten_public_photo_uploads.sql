-- Fixtures, public discussions and marketplace listings still use this bucket.
-- Preserve public reads and existing objects. Restrict new uploads to the flat
-- user folder used by the app and by account deletion.
drop policy "Authenticated upload discussion photos" on storage.objects;

create policy "Members upload public photos to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'discussion-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and cardinality(storage.foldername(name)) = 1
    and storage.filename(name) <> ''
  );
