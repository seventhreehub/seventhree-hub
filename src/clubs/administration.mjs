const protectedRoles = ['admin', 'regional_admin', 'club_secretary'];
export const basicMembershipRoles = ['rider', 'volunteer', 'spectator'];

export function membershipRoleOptions(row, actor, {globalAdmin, secretary}) {
  if (!row || row.user_id === actor) return [];
  if (!globalAdmin && (row.roles?.some(role => protectedRoles.includes(role))
    || (row.roles?.includes('manager') && !secretary))) return [];
  return globalAdmin || secretary ? [...basicMembershipRoles, 'manager'] : basicMembershipRoles;
}

export function toggleClubRole(current, role) {
  const roles = current.includes(role) ? current.filter(item => item !== role) : [...current, role];
  return roles.length ? roles : ['spectator'];
}

export function filterClubEvents(events, period, query, now) {
  const search = query.trim().toLocaleLowerCase('en-GB');
  return events.filter(event => {
    const start = Date.parse(event.event_timestamp);
    const matchesPeriod = period === 'all' || (Number.isFinite(start) &&
      (period === 'upcoming' ? start >= now : start < now));
    return matchesPeriod && [event.title, event.venue, event.competition].some(
      value => typeof value === 'string' && value.toLocaleLowerCase('en-GB').includes(search),
    );
  }).sort((a, b) => {
    const first = Date.parse(a.event_timestamp);
    const second = Date.parse(b.event_timestamp);
    if (!Number.isFinite(first)) return Number.isFinite(second) ? 1 : 0;
    if (!Number.isFinite(second)) return -1;
    return period === 'past' ? second - first : first - second;
  });
}

export function membershipError(error) {
  return error?.code === '40001'
    ? 'Someone changed this membership. The list has been refreshed. Review it before trying again.'
    : 'The membership may have changed or your access may have been removed. Review the refreshed list.';
}
