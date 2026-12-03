import { parseShareLink } from '../../shareLinks.js';

let nextShareRequest = 0;

export function redirectSystemPath({ path }) {
  const target = parseShareLink(path);
  if (!target) return path;

  nextShareRequest += 1;
  return `/?shareKind=${target.kind}&shareId=${target.id}&shareRequest=${nextShareRequest}`;
}
