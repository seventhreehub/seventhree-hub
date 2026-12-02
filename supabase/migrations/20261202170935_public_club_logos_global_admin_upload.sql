create table public.club_logos (
  club_id uuid primary key references public.clubs(id) on delete cascade,
  object_path text not null unique,
  constraint club_logo_path check (
    split_part(object_path,'/',1)=club_id::text
    and object_path ~ '^[0-9a-f-]{36}/[0-9]{13}-[0-9a-z]{8}[.](png|jpg|webp)$'
  )
);
alter table public.club_logos enable row level security;
revoke all on public.club_logos from public, anon, authenticated;
grant select on public.club_logos to anon, authenticated;
grant insert (club_id, object_path), update (object_path), delete on public.club_logos to authenticated;
create policy "Public read club logos" on public.club_logos for select to anon, authenticated using (true);
create policy "Global admins add club logos" on public.club_logos for insert to authenticated with check ((select public.is_admin()));
create policy "Global admins replace club logos" on public.club_logos for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Global admins remove club logos" on public.club_logos for delete to authenticated using ((select public.is_admin()));
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('club-logos','club-logos',true,524288,array['image/png','image/jpeg','image/webp']);
create policy "Global admins upload club logos" on storage.objects for insert to authenticated with check (
  bucket_id='club-logos' and (select public.is_admin())
  and name ~ '^[0-9a-f-]{36}/[0-9]{13}-[0-9a-z]{8}[.](png|jpg|webp)$'
  and exists (select 1 from public.clubs c where c.id::text=split_part(name,'/',1))
);
create policy "Global admins inspect logo objects" on storage.objects for select to authenticated using (bucket_id='club-logos' and (select public.is_admin()));
create policy "Global admins delete logo objects" on storage.objects for delete to authenticated using (
  bucket_id='club-logos' and (select public.is_admin())
  and not exists (select 1 from public.club_logos l where l.object_path=name)
);
