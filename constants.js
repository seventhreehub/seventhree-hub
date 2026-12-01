export const UK_REGIONS = [
  'North & Scotland',
  'Midlands',
  'Eastern',
  'South & South Wales',
  'International',
];

export const COMPETITIONS = [
  'North & Scotland League',
  'Northern Fours',
  'Northern KO Cup',
  'Midlands League',
  'Midlands Fours',
  'South & Eastern League',
  'South & South Wales League',
  'CS Cup',
  'British Club Championship',
  'British Individual',
  'International / Test Match',
  'Friendly / Challenge',
];

export const STANDINGS_REGIONS = [
  {
    region: 'North & Scotland',
    leagues: ['North & Scotland League', 'Northern Fours'],
  },
  {
    region: 'Midlands',
    leagues: ['Midlands League', 'Midlands Fours'],
  },
  {
    region: 'South & Eastern',
    leagues: ['South & Eastern League', 'South & South Wales League'],
  },
  {
    region: 'National',
    leagues: ['British Club Championship'],
  },
];

export const LEAGUE_CATEGORY_FILTERS = [
  'All',
  'North & Scotland',
  'Midlands',
  'South & Eastern',
  'National',
  'International',
  'Other',
];

export function getCompetitionCategory(competitionName) {
  const c = (competitionName || '').toLowerCase();
  if (!c) return 'Other';
  if (c.includes('north') || c.includes('scotland') || c.includes('northern')) {
    return 'North & Scotland';
  }
  if (c.includes('midland')) {
    return 'Midlands';
  }
  if (c.includes('south') || c.includes('eastern') || c.includes('wales')) {
    return 'South & Eastern';
  }
  if (c.includes('british') || c.includes('cs cup') || c.includes('national')) {
    return 'National';
  }
  if (
    c.includes('international') ||
    c.includes('test') ||
    c.includes('world') ||
    c.includes('european')
  ) {
    return 'International';
  }
  return 'Other';
}

export const ROSTER_ROLE_TABS = [
  { key: 'all', label: 'All' },
  { key: 'rider', label: 'Riders' },
  { key: 'volunteer', label: 'Volunteers' },
  { key: 'manager', label: 'Managers' },
  { key: 'club_secretary', label: 'Secretary' },
  { key: 'spectator', label: 'Spectators' },
];

export const ANNOUNCEMENT_TARGET_ROLES = [
  { key: 'rider', label: 'Riders' },
  { key: 'volunteer', label: 'Volunteers' },
  { key: 'spectator', label: 'Spectators' },
  { key: 'manager', label: 'Managers' },
  { key: 'club_secretary', label: 'Club Secretary' },
];

export const ITEM_CONDITIONS = [
  'New',
  'Used - Like New',
  'Used - Good',
  'Spares / Repairs',
];

export const ALL_ASSIGNABLE_ROLES = [
  'rider',
  'volunteer',
  'spectator',
  'manager',
  'club_secretary',
  'regional_admin',
  'admin',
];

export const GLOBAL_ASSIGNABLE_ROLES = [
  'spectator',
  'volunteer',
  'regional_admin',
  'admin',
];

export function formatEventDateTime(dateObj) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const hrs = String(dateObj.getHours()).padStart(2, '0');
  const mins = String(dateObj.getMinutes()).padStart(2, '0');
  return `${days[dateObj.getDay()]} ${dateObj.getDate()} ${months[dateObj.getMonth()]} ${dateObj.getFullYear()} • ${hrs}:${mins}`;
}