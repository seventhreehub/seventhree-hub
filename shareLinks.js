const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const shareKinds = new Set(['match', 'marketplace', 'thread', 'club', 'league']);

export function getSharedContent(kind, id) {
  if (!shareKinds.has(kind) || typeof id !== 'string' || !UUID.test(id)) return null;
  return { kind, id: id.toLowerCase() };
}

export function parseShareLink(path) {
  if (typeof path !== 'string') return null;
  const match = /^(?:seventhreehub:\/\/\/?|\/)?(match|marketplace|thread|club|league)\/([0-9a-f-]+)\/?$/i.exec(path);
  return match ? getSharedContent(match[1].toLowerCase(), match[2]) : null;
}

// Both shared links and notification taps must pass the same checks before any lookup.
export function allowedSurfaceLink(access,kind,id) {
  if (access?.band !== 'adult' || !getSharedContent(kind,id)) return false;
  return (kind === 'marketplace' && access.marketplace === true)
    || (kind === 'thread' && access.community === true);
}
