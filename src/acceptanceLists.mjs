import { trackDateKey } from "../fixtureTimes.mjs";

export function isUpcomingFixture(fixture, now) {
  if (fixture.is_live) return true;
  if (fixture.result_summary?.trim()) return false;
  if (!fixture.event_timestamp) return true;
  return Date.parse(fixture.event_timestamp) >= now;
}

export function filterMarketplace(listings, filter, search) {
  const words = search.trim().toLocaleLowerCase('en-GB').split(/\s+/).filter(Boolean);
  return listings.filter(item => {
    if (filter === 'available' && item.is_sold) return false;
    if (filter === 'sold' && !item.is_sold) return false;
    const text = [item.title, item.description].filter(Boolean).join(' ').toLocaleLowerCase('en-GB');
    return words.every(word => text.includes(word));
  });
}

export function groupMatchCards(fixtures, championships, past = false) {
  const unique = new Map();
  for (const fixture of fixtures) {
    unique.set('fixture:'+fixture.id, { fixture, day:trackDateKey(fixture) });
  }
  for (const championship of championships) {
    unique.set('championship:'+championship.id, { championship, day:past ? championship.ends_on : championship.starts_on });
  }
  const groups = new Map();
  const cards = [...unique.values()].sort((a,b) => {
    if (!a.day || !b.day) return Number(!a.day) - Number(!b.day);
    return (past ? -1 : 1) * (a.day.localeCompare(b.day) ||
      (a.fixture?.event_timestamp || '').localeCompare(b.fixture?.event_timestamp || ''));
  });
  for (const card of cards) {
    const month = card.day?.slice(0,7) || '';
    if (!groups.has(month)) {
      const monthLabel = month ? new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})
        .format(new Date(month+'-01T00:00:00Z')) : 'Date TBC';
      groups.set(month,{monthLabel,cards:[]});
    }
    groups.get(month).cards.push(card);
  }
  return [...groups.values()];
}

export function scopedRecords(grant, records, clubs, leagues) {
  if (!grant || grant.revoked_at) return [];
  const fixtures = grant.permission === 'manage_fixtures';
  if (!fixtures && grant.permission !== 'manage_standings') return [];
  return records.filter(record => {
    const club = fixtures && clubs.find(c=>c.id===record.club_id);
    const league = fixtures ? leagues.find(l=>l.name===record.competition) : record;
    if (!fixtures && (!league.in_standings || league.archived_at)) return false;
    if (grant.scope_type==='global') return true;
    const key = grant.scope_value;
    if (!key) return false;
    if (grant.scope_type==='club') return fixtures && key===club?.id;
    if (grant.scope_type==='league') return key===league?.id;
    return grant.scope_type==='region' && (key===club?.region || key===league?.region);
  });
}

export function fixtureStatus(event, now) {
  if (event.is_live) return 'Live';
  return isUpcomingFixture(event, now) ? 'Upcoming' : 'Past';
}
