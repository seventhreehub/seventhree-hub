// Navigation memory contains offsets only. Each signed-in tree has its own instance.
export function scrollMemory(limit = 32) {
  const offsets = new Map();
  return {
    /** @param {string} key @param {number} y */
    remember(key, y) {
      if (!Number.isFinite(y)) return;
      offsets.delete(key);
      offsets.set(key, Math.max(0, y));
      if (offsets.size > limit) offsets.delete(offsets.keys().next().value);
    },
    /** @param {string} key */
    restore: (key) => offsets.get(key) ?? 0,
  };
}
/** @typedef {{pageX:number,pageY:number}} Point */
/** @param {Point|null} start @param {Point|null} end */
export function isBackSwipe(start, end) {
  if (!start || !end || start.pageX > 24 || start.pageX < 0) return false;
  const dx = end.pageX - start.pageX;
  return dx >= 74 && Math.abs(end.pageY - start.pageY) < Math.min(44, dx / 3);
}
/** @param {string} section @param {Record<string,unknown[]>} parts */
export function sectionPath(section, parts) {
  const values = parts[section] || [];
  return JSON.stringify([section, ...values.filter((v) => v != null)]);
}
