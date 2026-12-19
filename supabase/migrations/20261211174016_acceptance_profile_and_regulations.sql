alter table public.profiles add column name_change_available_at timestamptz;

create function competition_private.guard_profile_name() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_op = 'INSERT' then
    new.name_change_available_at := null;
  elsif new.full_name is distinct from old.full_name then
    new.full_name := btrim(new.full_name);
    if new.full_name is null or length(new.full_name) not between 1 and 100 then
      raise exception 'Enter a display name of 1 to 100 characters.';
    end if;
    if current_user in ('authenticated','anon') then
      if (select auth.uid()) is distinct from old.id then
        raise exception 'Use the audited name correction action for another member.';
      end if;
      if old.name_change_available_at > now() then
        raise exception 'You can change your display name once every seven days.';
      end if;
      new.name_change_available_at := now() + interval '168 hours';
    else
      new.name_change_available_at := old.name_change_available_at;
    end if;
  else
    new.name_change_available_at := old.name_change_available_at;
  end if;
  return new;
end;
$$;
create trigger guard_profile_name before insert or update on public.profiles
for each row execute function competition_private.guard_profile_name();

create function public.correct_profile_name(p_profile uuid,p_name text,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
declare
  actor uuid := (select auth.uid());
  clean_name text := btrim(p_name);
  reason text := btrim(p_reason);
begin
  if actor is null or not public.is_app_admin() then raise exception 'Only Global Admins can correct a display name.'; end if;
  if clean_name is null or length(clean_name) not between 1 and 100 then raise exception 'Enter a display name of 1 to 100 characters.'; end if;
  if reason is null or length(reason) not between 3 and 300 then raise exception 'Enter a reason of 3 to 300 characters.'; end if;
  update public.profiles set full_name=clean_name where id=p_profile and full_name is distinct from clean_name;
  if not found then raise exception 'Choose a member and enter a different display name.'; end if;
  insert into public.audit_logs(actor_id,actor_name,action,entity_type,entity_id,details)
  values (actor,coalesce((select full_name from public.profiles where id=actor),'Global Admin'),
    'correct_display_name','profile',p_profile::text,reason);
end;
$$;
revoke execute on function public.correct_profile_name(uuid,text,text) from public,anon;
grant execute on function public.correct_profile_name(uuid,text,text) to authenticated;

alter table public.regulation_documents alter column source_url drop not null;
alter table public.regulation_documents add constraint regulation_published_source
check (status='draft' or source_url is not null);

create function competition_private.supersede_published_regulation() returns trigger
language plpgsql set search_path='' as $$
begin
  if new.status <> 'current' or new.supersedes_id is null then return null; end if;
  if tg_op='UPDATE' and old.status='current' then return null; end if;
  perform 1 from public.regulation_documents where id=new.supersedes_id and status='current' for update;
  if not found then raise exception 'Select a current regulation to supersede.'; end if;
  update public.regulation_documents set status='superseded' where id=new.supersedes_id;
  return null;
end;
$$;
create trigger supersede_published_regulation after insert or update on public.regulation_documents
for each row execute function competition_private.supersede_published_regulation();

alter table public.regulation_documents add column pdf_path text
check (pdf_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.pdf$');
alter table public.regulation_documents drop constraint regulation_published_source;
alter table public.regulation_documents add constraint regulation_published_source
check (status='draft' or source_url is not null or pdf_path is not null);
grant insert(pdf_path),update(pdf_path) on public.regulation_documents to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('regulation-pdfs','regulation-pdfs',false,5242880,array['application/pdf'])
on conflict (id) do nothing;

create policy "Rules editors upload PDFs to their own folder" on storage.objects for insert to authenticated
with check (bucket_id='regulation-pdfs' and (select public.has_permission('manage_regulations'))
  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.pdf$'
  and split_part(name,'/',1)=(select auth.uid())::text);
create policy "Read eligible rule PDFs" on storage.objects for select to anon,authenticated
using (bucket_id='regulation-pdfs' and exists (
  select 1 from public.regulation_documents d where d.pdf_path=name and d.status='current'
));
create policy "Rules editors read regulation PDFs" on storage.objects for select to authenticated
using (bucket_id='regulation-pdfs' and (select public.has_permission('manage_regulations')));

create function competition_private.guard_regulation_pdf() returns trigger
language plpgsql set search_path='' as $$
begin
  if tg_op='UPDATE' then
    if new.pdf_path is not distinct from old.pdf_path then return new; end if;
    if old.status <> 'draft' then raise exception 'Create a new version to replace a published PDF.'; end if;
    if new.verified_on is not null and new.verified_on is not distinct from old.verified_on then
      raise exception 'Verify the replacement PDF and update the verification date.';
    end if;
  end if;
  if new.pdf_path is not null and not exists(
    select 1 from storage.objects where bucket_id='regulation-pdfs' and name=new.pdf_path
  ) then raise exception 'Upload a PDF before saving its reference.'; end if;
  return new;
end;
$$;
create trigger guard_regulation_pdf before insert or update on public.regulation_documents
for each row execute function competition_private.guard_regulation_pdf();
