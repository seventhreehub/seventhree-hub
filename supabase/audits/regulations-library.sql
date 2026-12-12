-- Phase 3 only. Roll back the synthetic members, grants, documents and audit rows.
begin;
insert into auth.users(id) values ('66100000-0000-4000-8000-000000000001'),('66100000-0000-4000-8000-000000000002');
insert into public.profiles(id,full_name,base_roles) values
 ('66100000-0000-4000-8000-000000000001','Synthetic regulations editor',array['rider']::public.user_role[]),
 ('66100000-0000-4000-8000-000000000002','Synthetic central operator',array['admin']::public.user_role[])
on conflict(id) do update set base_roles=excluded.base_roles;
insert into public.admin_grants(user_id,permission,scope_type) values
 ('66100000-0000-4000-8000-000000000001','manage_regulations','global');
set local role authenticated;
select set_config('request.jwt.claim.sub','66100000-0000-4000-8000-000000000001',true);
do $$
begin
  begin
    insert into public.regulation_documents(title,issuer,category,version,source_url)
      values ('Denied','Test authority','rules','0','https://example.org/rules');
    raise exception 'Legacy grant still permits central changes';
  exception when insufficient_privilege then null; end;
end;
$$;
select set_config('request.jwt.claim.sub','66100000-0000-4000-8000-000000000002',true);
insert into public.regulation_documents(title,issuer,category,version,source_url,status,verified_on)
values ('Synthetic rules','Test authority','rules','1','https://example.org/rules-1','current',current_date),
 ('Synthetic rules','Test authority','rules','2','https://example.org/rules-2','draft',null);
insert into public.regulation_documents(title,issuer,category,version,source_url,status,verified_on,supersedes_id)
select title,issuer,category,'4','https://example.org/current','current',current_date,id
from public.regulation_documents where issuer='Test authority' and version='1';
set local role anon;
select set_config('request.jwt.claim.sub','',true);
do $$
begin
  if (select count(*) from public.regulation_documents where issuer='Test authority')<>2
     or not exists(select from public.regulation_documents where issuer='Test authority' and status='superseded') then
    raise exception 'Draft data leaked or historical rule unavailable';
  end if;
end;
$$;
reset role;
update public.admin_grants set revoked_at=now() where user_id='66100000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub','66100000-0000-4000-8000-000000000001',true);
do $$
begin
  if public.has_permission('manage_regulations') or exists(select from public.regulation_documents where issuer='Test authority' and status='draft') then
    raise exception 'Revocation did not remove draft access';
  end if;
  begin
    insert into public.regulation_documents(title,issuer,category,version,source_url)
    values ('Forbidden','Test authority','rules','3','https://example.org/rules-3');
    raise exception 'Allowed a revoked editor write';
  exception when insufficient_privilege then null; end;
end;
$$;
reset role;
select 'regulation delegation, version preservation and guest checks passed' as result;
rollback;
