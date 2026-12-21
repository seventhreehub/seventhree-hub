/**
 * @typedef {{id:string, country?:string, track_address?:string}} Club
 * @typedef {{club_id:string,venue:string,venue_lat?:number,venue_lng?:number}} Venue
 * @typedef {{track:string,day:string,kind:string,ms:number|null,method?:string,context?:string}} RecordRow
 * @typedef {{season:string,competition:string,meeting:string,points:number|null,day:string|null,track:string|null}} Finish
 */
export const visits = { raced: 'Raced', trained: 'Trained', spectated: 'Spectated' };
export const timings = { standing: 'Standing start', flying: 'Flying lap', four: 'Four laps' };

/** @param {string} value */
export function milliseconds(value) {
  const clean = value.trim().replace(',', '.');
  if (!/^\d{1,7}(\.\d{1,3})?$/.test(clean)) return null;
  const ms = Math.round(Number(clean) * 1000);
  return ms > 0 && ms <= 2147483647 ? ms : null;
}

/** @param {string} day */
export function validDay(day) {
  if (!/^\d{4}-\d\d-\d\d$/.test(day)) return false;
  const time = Date.parse(day + 'T00:00:00Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === day;
}

/** @param {Finish[]} results @param {string} season @param {string|null} [competition] */
export function seasonStats(results, season, competition) {
  const rows = results.filter((r) => r.season === season && (!competition || r.competition === competition));
  const complete = rows.length > 0 && rows.every((r) => Number.isFinite(r.points));
  const dated = rows.every((item) => item.day);
  let sum = 0;
  const progression = [...rows]
    .sort((a, b) => (a.day || '').localeCompare(b.day || ''))
    .map((r) => {
      if (complete && r.points != null) sum += Math.round(r.points * 1000);
      return { ...r, total: complete && dated ? sum / 1000 : null };
    });
  return {
    meetings: rows.length || null,
    points: complete ? sum / 1000 : null,
    average: complete ? Number((sum / 1000 / rows.length).toFixed(3)) : null,
    progression,
  };
}

/** @param {string|undefined} s */
const clean = (s) => s?.trim().toLowerCase().replace(/\s+/g, ' ');
/** @param {Club|undefined} club */
export function trackKey(club) {
  return club?.track_address?.trim() ? [clean(club.country), clean(club.track_address)].join('|') : club?.id;
}

/** @param {Club[]} clubs @param {Venue[]} events */
export function directory(clubs, events) {
  const places = new Map();
  for (const e of events) {
    if (!e.venue?.trim() || e.venue_lat == null || e.venue_lng == null) continue;
    const lat = Number(e.venue_lat),
      lon = Number(e.venue_lng);
    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
      const key = e.club_id + '|' + clean(e.venue);
      const prev = places.get(key);
      places.set(
        key,
        prev === null || (prev && (prev.lat !== lat || prev.lon !== lon)) ? null : { lat, lon },
      );
    }
  }
  return clubs
    .filter((c) => c.track_address?.trim())
    .map((c) => ({ ...c, coords: places.get(c.id + '|' + clean(c.track_address)) }));
}

/** @param {RecordRow[]} records @param {Finish[]} results @param {Club[]} tracks */
export function passport(records, results, tracks) {
  const entries = [
    ...records.filter((r) => r.ms == null),
    ...results.flatMap((r) =>
      r.track && r.day ? [{ track: r.track, day: r.day, kind: 'raced', verified: true, id: r.meeting }] : [],
    ),
  ];
  const places = new Map(),
    byId = new Map(tracks.map((t) => [t.id, t]));
  for (const entry of entries.sort((a, b) => b.day.localeCompare(a.day))) {
    const club = byId.get(entry.track);
    const key = trackKey(club) || entry.track;
    if (!places.has(key)) places.set(key, { club, entries: [], latest: entry.day });
    const group = places.get(key);
    group.first = entry.day;
    group.entries.push(entry);
  }
  return [...places.values()];
}

/** @param {RecordRow[]} records @param {Club[]} tracks */
export function personalBests(records, tracks) {
  const groups = new Map();
  for (const row of records
    .filter((r) => r.ms != null)
    .sort((a, b) => a.day.localeCompare(b.day) || Number(a.ms) - Number(b.ms))) {
    if (row.ms == null) continue;
    const club = tracks.find((t) => t.id === row.track);
    const key = (trackKey(club) || row.track) + '|' + row.kind;
    if (!groups.has(key))
      groups.set(key, { club, kind: row.kind, best: row.ms, history: [], methods: new Map() });
    const g = groups.get(key);
    const series = timingSeries(row);
    const comparison = g.methods.get(series) ?? row.ms;
    g.history.unshift({ ...row, gain: Math.max(0, comparison - row.ms) });
    g.methods.set(series, Math.min(comparison, row.ms));
    g.best = Math.min(row.ms, g.best);
  }
  return [...groups.values()];
}

// Round only at the point of presentation, using thousandths from the source rows.
export function meanLabel(stats) {
  if (stats.points == null || !stats.meetings) return '—';
  return (Math.round(Math.round(stats.points * 1000) / (10 * stats.meetings)) / 100).toFixed(2);
}

export function friendlyDay(day) {
  return validDay(day)
    ? new Date(day + 'T12:00:00Z').toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : 'Date unavailable';
}

// No route, venue, individual, date or timing fields in the shared payload.
export function passportSummary(groups) {
  const countries = new Set(groups.map((g) => g.club?.country?.trim().toLowerCase()).filter(Boolean));
  return {
    countries: countries.size,
    message:
      'My SevenThree Hub Track Passport • ' +
      groups.length +
      ' ' +
      (groups.length === 1 ? 'track' : 'tracks') +
      (countries.size
        ? ' across ' + countries.size + ' ' + (countries.size === 1 ? 'country' : 'countries')
        : ''),
  };
}

export function viewport(coords, zoom) {
  const centre = (v) => Math.max(0, Math.min(100 * (zoom - 1), v * zoom - 50));
  return { zoom, x: centre(50 + (coords?.lon || 0) / 3.6), y: centre(50 - (coords?.lat || 0) / 1.8) };
}

// Verified context is unavailable for older attempts. Never pool them with attributed ones.
export function timingSeries(row) {
  return [row.method || 'unknown', row.context || 'unknown'].join(':');
}
