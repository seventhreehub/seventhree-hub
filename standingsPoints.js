const POINTS_SCALE = 1000;
const MIN_POINTS = -2147483648;
const MAX_POINTS = 2147483647;

/** @param {string | number} input */
export function parseStandingsPoints(input) {
  const value = String(input).trim().replace(',', '.');
  if (!/^-?(?:\d+(?:\.\d{1,3})?|\.\d{1,3})$/.test(value)) return null;
  const points = Number(value);
  return points >= MIN_POINTS && points <= MAX_POINTS ? points : null;
}

/**
 * @param {string | number} current
 * @param {number} delta
 */
export function adjustStandingsPoints(current, delta) {
  // Work in thousandths so increments preserve the stored decimal exactly.
  const adjusted = (Math.round(Number(current) * POINTS_SCALE) + delta * POINTS_SCALE) / POINTS_SCALE;
  return parseStandingsPoints(adjusted);
}
