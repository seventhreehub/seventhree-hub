-- Retain grants for audit and rollback. Only central operators (Global Admin)
-- can use the existing audited configuration RPCs and rules editor policies.
do $migration$
declare
  endpoint regprocedure;
  definition text;
begin
  foreach endpoint in array array[
    'public.save_standings_season(uuid,integer,boolean,integer,integer,jsonb)'::regprocedure,
    'public.configure_standings_fixture(uuid,integer,text,uuid[])'::regprocedure
  ] loop
    -- Keep the installed version's scoring safeguards and existing ACLs.
    definition := pg_get_functiondef(endpoint);
    if position(E'\nbegin\n' in definition)=0 then
      raise exception 'Review the changed configuration function %', endpoint;
    end if;
    execute replace(definition, E'\nbegin\n', $guard$
begin
  if public.is_app_admin() is not true then
    raise exception using errcode='42501', message='Contact SevenThree Hub for scoring configuration';
  end if;
$guard$);
  end loop;
end
$migration$;

alter policy "Rules editors read drafts and archives" on public.regulation_documents
  using ((select public.is_app_admin()));
alter policy "Rules editors add documents" on public.regulation_documents
  with check ((select public.is_app_admin()));
alter policy "Rules editors maintain documents" on public.regulation_documents
  using ((select public.is_app_admin())) with check ((select public.is_app_admin()));
alter policy "Rules editors associate a league" on public.league_regulations
  with check ((select public.is_app_admin()));
alter policy "Rules editors remove a league association" on public.league_regulations
  using ((select public.is_app_admin()));
alter policy "Rules editors read regulation PDFs" on storage.objects
  using (bucket_id='regulation-pdfs' and (select public.is_app_admin()));
alter policy "Rules editors upload PDFs to their own folder" on storage.objects
  with check (bucket_id='regulation-pdfs' and (select public.is_app_admin())
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.pdf$'
    and split_part(name,'/',1)=(select auth.uid())::text);
