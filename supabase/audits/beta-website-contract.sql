-- Phase 3, read-only. Match the inspected timezone review snapshot's guest
-- projections and filters without retrieving any data. No site deployment.
begin read only;
set local role anon;
select id,club_id,title,event_date,event_timestamp,venue,competition,participating_club_ids,
 is_live,score_mode,result_summary,individual_scores,match_report,event_timezone,timezone_review_reason
 from public.club_events where event_type='match' order by event_timestamp nulls last limit 0;
select id,name,region,track_address,club_type from public.clubs order by name limit 0;
select id,league_name,team_name,season_year,played,won,drawn,lost,league_points
 from public.league_standings order by league_points desc limit 0;
select name,in_standings from public.leagues order by name limit 0;
select club_id,object_path from public.club_logos limit 0;
select id,title,body,category,created_at from public.news_posts
 where audience_type='public' order by created_at desc limit 0;
select 'Guest projection checks passed' as result;
rollback;
