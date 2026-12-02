alter policy "Global admins upload club logos" on storage.objects with check (
  bucket_id='club-logos' and (select public.is_admin())
  and storage.objects.name ~ '^[0-9a-f-]{36}/[0-9]{13}-[0-9a-z]{8}[.](png|jpg|webp)$'
  and exists (select 1 from public.clubs c where c.id::text=split_part(storage.objects.name,'/',1))
);
