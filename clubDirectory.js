export function clubsForDirectory(clubs, country, region) {
  return clubs.filter(club =>
    (club.country || 'United Kingdom') === country &&
    club.name !== country &&
    (!region || club.region === region)
  );
}
