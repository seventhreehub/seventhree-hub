-- Public contact cards need only approved names, clubs and officer roles.
-- Preserve the existing view and its owner filter. Do not grant base table reads.
revoke select on public.club_leaders_public from public,anon,authenticated;
revoke select(user_id) on public.club_leaders_public from public,anon,authenticated;
grant select(club_id,full_name,roles) on public.club_leaders_public to anon,authenticated;
