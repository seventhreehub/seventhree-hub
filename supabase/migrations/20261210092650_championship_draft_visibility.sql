-- Use the row under evaluation rather than looking up a just-inserted draft.
grant execute on function competition_private.has_championship_scope(text,uuid,text,text,uuid,uuid) to anon;
alter policy "Read visible editions" on public.championship_editions to anon,authenticated
using (status<>'draft' or exists (
  select from (values ('manage_championships'),('manage_championship_entries'),('publish_championship_results'),
    ('confirm_championship_progression')) p(permission)
  where competition_private.has_championship_scope(p.permission,
    championship_editions.id, championship_editions.country_code, championship_editions.region,
    championship_editions.league_id, championship_editions.host_club_id)
));
