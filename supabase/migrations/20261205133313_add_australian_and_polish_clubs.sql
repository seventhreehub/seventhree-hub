-- Australian clubs supplied by the directory owner and Polish entrants from the
-- ICSF 2026 European Club Championships draw. Keep national squad rows intact.
insert into public.clubs (name, country, region, club_type, track_status)
values
  ('Le Fevre', 'Australia', 'South Australia', 'international', null),
  ('Salisbury', 'Australia', 'South Australia', 'international', null),
  ('Murraylands', 'Australia', 'South Australia', 'international', null),
  ('Findon', 'Australia', 'South Australia', 'international', null),
  ('Harpagan Zielona Góra', 'Poland', 'Poland', 'international', null),
  ('ZKS Zielona Góra', 'Poland', 'Poland', 'international', null),
  ('Szawer Leszno', 'Poland', 'Poland', 'international', null),
  ('Mustang Żołędowo', 'Poland', 'Poland', 'international', null),
  ('Victoria Poczesna', 'Poland', 'Poland', 'international', null),
  ('Omega Ostrów Wielkopolski', 'Poland', 'Poland', 'international', null),
  ('Lwy Częstochowa', 'Poland', 'Poland', 'international', null),
  ('Orzeł Gniezno', 'Poland', 'Poland', 'international', null),
  ('TSŻ Toruń', 'Poland', 'Poland', 'international', null)
on conflict (name) do nothing;
