begin;

create function app_private.resolve_content_report(p_report_id uuid, p_remove_content boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  report public.content_reports%rowtype;
  removed integer;
  actor_name text;
  outcome text := 'dismissed';
begin
  if caller is null or public.can_moderate() is not true then
    raise exception 'Moderator permission required' using errcode = '42501';
  end if;
  if p_remove_content is null then
    raise exception 'Choose how to resolve the report' using errcode = '22023';
  end if;

  select * into report from public.content_reports
  where id = p_report_id and status = 'open'
  for update;
  if not found then
    return 'closed';
  end if;

  if p_remove_content then
    case report.content_type
      when 'forum_thread' then delete from public.discussion_threads where id = report.content_id;
      when 'forum_post' then delete from public.discussion_posts where id = report.content_id;
      when 'marketplace_listing' then delete from public.marketplace_listings where id = report.content_id;
      when 'marketplace_comment' then delete from public.marketplace_comments where id = report.content_id;
      else return 'unavailable';
    end case;
    get diagnostics removed = row_count;
    if removed = 0 then
      return 'unavailable';
    end if;

    select full_name into actor_name from public.profiles where id = caller;
    insert into public.audit_logs (actor_id, actor_name, action, entity_type, entity_id, details)
    values (caller, coalesce(actor_name, 'Moderator'), 'remove_reported_content',
            report.content_type, report.content_id::text, report.reason);
    outcome := 'actioned';
  end if;

  update public.content_reports
  set status = outcome, resolved_by = caller, resolved_at = now()
  where id = report.id;
  return outcome;
end;
$$;

revoke all on function app_private.resolve_content_report(uuid, boolean) from public, anon, authenticated;
grant execute on function app_private.resolve_content_report(uuid, boolean) to authenticated;

create function public.resolve_content_report(p_report_id uuid, p_remove_content boolean)
returns text
language sql
security invoker
set search_path = ''
as $$
  select app_private.resolve_content_report(p_report_id, p_remove_content);
$$;

revoke all on function public.resolve_content_report(uuid, boolean) from public, anon, authenticated;
grant execute on function public.resolve_content_report(uuid, boolean) to authenticated;

commit;
