-- ALREADY APPLIED to the live project by Claude on 30 Nov 2026. Do NOT run it again.
-- Tables created without explicit grants were unreachable from the app
-- (RLS policies existed, but the roles had no table privileges at all).

-- Suggestions box: anyone may submit, admins read (policies already exist)
grant insert on public.app_suggestions to anon, authenticated;
grant select on public.app_suggestions to authenticated;

-- Marketplace "Questions & Offers"
grant select on public.marketplace_comments to anon, authenticated;
grant insert, delete on public.marketplace_comments to authenticated;

-- New moderation tables
grant select, insert, update on public.content_reports to authenticated;
grant select, insert, delete on public.user_blocks to authenticated;

-- Server functions (service role) need to read members and clear dead push tokens
grant select on public.profiles, public.user_roles, public.club_announcements,
  public.club_events, public.clubs to service_role;
grant update (expo_push_token) on public.profiles to service_role;

-- Defence in depth: guests have no business reading the raw profiles table
revoke select on public.profiles from anon;

-- Tidy: API roles never need these table-level powers
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
