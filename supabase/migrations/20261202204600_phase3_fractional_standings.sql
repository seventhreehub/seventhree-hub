begin;

-- Numeric preserves existing whole points and stores fractions exactly.
-- A check rejects excess precision rather than rounding a submitted score.
alter table public.league_standings
  alter column league_points type numeric using league_points::numeric,
  add constraint league_standings_points_range_and_precision check (
    league_points between -2147483648 and 2147483647
    and league_points = round(league_points, 3)
  );

commit;
