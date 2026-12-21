export const startupReads = Object.freeze(['directory', 'events', 'catalog', 'news']);
export const marketplacePageSize = 16;

const sectionReads = {
  home: ['directory', 'events', 'news', 'followedClubs', 'matchFollows'],
  personal: ['directory','events','followedClubs','matchFollows'],
  hub: ['directory', 'events', 'catalog', 'matchFollows', 'openMatch', 'championships'],
  standings: ['standings', 'automaticStandings'],
  my_clubs: ['directory', 'events', 'followedClubs', 'membership'],
  directory: ['directory', 'events'],
  marketplace: ['directory', 'marketplace', 'openListing'],
  news: ['news'],
  featured: ['featured'],
  regulations: ['regulations'],
  forums: ['directory', 'discussion'],
  moderation: ['reports'],
  settings: ['followedClubs'],
  delegated_admin: ['directory', 'events', 'catalog'],
  admin: ['directory', 'catalog', 'audit', 'reports'],
};

export function refreshReads(section, signedIn) {
  const keys = sectionReads[section] || [];
  return signedIn ? ['identity', ...keys] : keys.filter(key => !['followedClubs', 'matchFollows', 'marketplace', 'membership'].includes(key));
}

// Older responses cannot replace a newer refresh or write across an identity
// change. Keep no payloads or promises here. The server still checks each read.
export function createLatestReads(identityRevision) {
  const requests = new Map();
  return key => {
    const revision = identityRevision();
    const sequence = (requests.get(key) || 0) + 1;
    requests.set(key, sequence);
    return () => revision === identityRevision() && requests.get(key) === sequence;
  };
}

export function authorDirectory(profiles, memberships) {
  const directory = new Map();
  for (const profile of profiles) {
    directory.set(profile.id, {name: profile.full_name || 'Member', roles: new Set(profile.base_roles || [])});
  }
  for (const member of memberships) {
    if (member.status !== 'approved') continue;
    if (!directory.has(member.user_id)) directory.set(member.user_id, {name: 'Member', roles: new Set()});
    for (const role of member.roles || []) directory.get(member.user_id).roles.add(role);
  }
  for (const entry of directory.values()) {
    entry.roles.delete('admin');
    entry.roles = entry.roles.size ? Array.from(entry.roles) : ['spectator'];
  }
  return directory;
}

export function dockColumns(width, fontScale) {
  return (width - 40) / Math.max(fontScale, 1) < 270 ? 3 : 5;
}

export function contrastRatio(first, second) {
  function luminance(hex) {
    const channels = hex.match(/[0-9a-f]{2}/gi).map(pair => Number.parseInt(pair, 16) / 255);
    return channels.map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
      .reduce((sum, channel, i) => sum + channel * [0.2126, 0.7152, 0.0722][i], 0);
  }
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

export const minimumTouchTarget=48;
export const mobileContrast=Object.freeze({
  dark:{controlBorder:'#6B6B77', dangerText:'#FF7274'},
  light:{controlBorder:'#777781', dangerText:'#B91C1C'},
});
