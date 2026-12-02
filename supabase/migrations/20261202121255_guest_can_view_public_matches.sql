-- The existing policy "Public view matches for match centre" already limits guests to matches only;
-- guests just lacked the table privilege, so the Match Centre was empty when signed out.
grant select on public.club_events to anon;