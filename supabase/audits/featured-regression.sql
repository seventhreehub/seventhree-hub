-- Phase 3 only. Exercises the migration with existing isolated accounts and rolls back every change.
begin;
-- Use synthetic identities and leave existing published content in place.
insert into auth.users(id) values ('66300000-0000-4000-8000-000000000001'),('66300000-0000-4000-8000-000000000002');
insert into public.profiles(id,full_name,base_roles) values
 ('66300000-0000-4000-8000-000000000001','Synthetic central editor',array['admin']::public.user_role[]),
 ('66300000-0000-4000-8000-000000000002','Synthetic contributor',array['rider']::public.user_role[])
on conflict(id) do update set base_roles=excluded.base_roles;
create temporary table featured_test_users as select
  '66300000-0000-4000-8000-000000000001'::uuid admin_id,
  '66300000-0000-4000-8000-000000000002'::uuid editor_id;
grant select on featured_test_users to anon, authenticated;

set local role authenticated;
select set_config('request.jwt.claim.sub', (select admin_id::text from featured_test_users), true) is not null;
do $$
begin
  if not public.is_app_admin() then raise exception 'No isolated Global Admin for test'; end if;
  update public.featured_settings set enabled = true where not enabled;
  insert into public.admin_grants(user_id,permission,scope_type,granted_by)
  select editor_id,'manage_featured_content','global',admin_id from featured_test_users;
end $$;

select set_config('request.jwt.claim.sub', (select editor_id::text from featured_test_users), true) is not null;
do $$
declare
  first_id uuid;
  next_id uuid;
  v_post jsonb;
begin
  if public.is_app_admin() then raise exception 'Grant elevated the editor'; end if;
  if not public.has_permission('manage_featured_content') or public.has_permission('post_news') then
    raise exception 'Incorrect permission boundary';
  end if;
  begin
    insert into public.admin_grants(user_id,permission,scope_type,granted_by)
    values (auth.uid(),'moderate_content','global',auth.uid());
    raise exception 'Editor granted their own permission';
  exception when insufficient_privilege then null;
  end;
  insert into public.featured_posts (title, category, format) values ('Featured regression draft','interviews','article');
  insert into public.featured_posts (title,category,format,description,attribution,article,status,publish_at,reviewed,display_order)
  values ('Featured regression public','interviews','article','An interview','Hub editorial team',
    '[{"type":"paragraph","text":"Interview body"}]','published',now()-interval '1 minute',true,10)
  returning id into first_id;
  insert into public.featured_posts (title,category,format,description,attribution,article,status,publish_at,reviewed,display_order,is_headline)
  values ('Featured regression headline','highlights','article','A headline','Hub editorial team',
    '[{"type":"heading","text":"Article heading"}]','published',now()-interval '1 minute',true,30,true)
  returning id into next_id;
  update public.featured_posts set is_headline=true, display_order=5 where id=first_id;
  if (public.featured_page()->'posts'->0->>'id')::uuid <> first_id then raise exception 'Headline selection failed'; end if;
  update public.featured_posts set status='archived' where id=first_id;
  if (public.featured_page()->'posts'->0->>'id')::uuid <> next_id then raise exception 'Archive did not hide article'; end if;
  update public.featured_posts set status='published' where id=first_id;
  if (public.featured_page()->'posts'->0->>'id')::uuid <> first_id then raise exception 'Republish failed'; end if;
  update public.featured_posts set is_headline=false, display_order=4 where id=first_id;
  update public.featured_posts set is_headline=false, display_order=5 where id=next_id;
  if (select array_agg((item->>'id')::uuid order by ord)
      from jsonb_array_elements(public.featured_page()->'posts') with ordinality as p(item,ord)
      where (item->>'id')::uuid in (first_id,next_id)) is distinct from array[first_id,next_id]
    then raise exception 'Reorder failed'; end if;
  update public.featured_posts set publish_at=now()+interval '1 hour' where id=first_id;
  if jsonb_array_length(public.featured_page(first_id)->'posts') <> 0 then raise exception 'Schedule leaked'; end if;
  update public.featured_posts set publish_at=now()-interval '1 hour',expires_at=now()-interval '1 minute' where id=first_id;
  if jsonb_array_length(public.featured_page(first_id)->'posts') <> 0 then raise exception 'Expired post leaked'; end if;
  update public.featured_posts set expires_at=null,status='draft' where id=first_id;
  if jsonb_array_length(public.featured_page(first_id)->'posts') <> 0 then raise exception 'Unpublished post leaked'; end if;
  begin
    update public.featured_posts set source_url='https://www.youtube.com@evil.invalid/watch?v=abcdefghijk' where id=next_id;
    raise exception 'Malicious link accepted';
  exception when check_violation then null;
  end;
  v_post := public.featured_page(next_id)->'posts'->0;
  if v_post ?| array['category','updated_at','status','reviewed'] then raise exception 'Private projection fields leaked'; end if;
  if v_post->'article'->0->>'type' <> 'heading' then raise exception 'Article detail missing'; end if;
  if (public.featured_page()->'posts'->0->'article') <> 'null'::jsonb then raise exception 'List included article body'; end if;
  if (select count(*) from public.featured_settings) > 0 then raise exception 'Editor can see administrative settings'; end if;
end $$;

set local role anon;
do $$
begin
  if (select count(*) from jsonb_array_elements(public.featured_page()->'posts') as p
    where p->>'title' like 'Featured regression %') <> 1 then raise exception 'Guest publication result incorrect'; end if;
  begin
    perform 1 from public.featured_posts;
    raise exception 'Guest can read editor table';
  exception when insufficient_privilege then null;
  end;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub', (select admin_id::text from featured_test_users), true) is not null;
do $$
begin
  if (select count(*) from public.audit_logs a join public.featured_posts p on a.entity_id=p.id::text
    where a.entity_type='featured_post' and p.title like 'Featured regression %') < 10 then
    raise exception 'Editorial audit trail missing';
  end if;
  update public.admin_grants set revoked_at=now()
    where user_id=(select editor_id from featured_test_users) and permission='manage_featured_content' and revoked_at is null;
end $$;
select set_config('request.jwt.claim.sub', (select editor_id::text from featured_test_users), true) is not null;
do $$
begin
  if public.has_permission('manage_featured_content') or (select count(*) from public.featured_posts)>0 then
    raise exception 'Revocation left editor access';
  end if;
  begin
    insert into public.featured_posts (title,category,format) values ('Unauthorised','other','article');
    raise exception 'Unauthorised insert succeeded';
  exception when insufficient_privilege then null;
  end;
end $$;
select 'Featured isolated RLS, projection, audit and workflow checks passed' as result;
rollback;
