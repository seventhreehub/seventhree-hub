export function perMeeting(total, played) {
  if (total == null || String(total).trim() === '' || !Number.isInteger(Number(played)) || played <= 0) return null;
  const value = Number(total) / played;
  return Number.isFinite(value) ? value.toFixed(2) : null;
}
export function chartCoordinates(rows, time) {
  const values = rows.map(r => Number(r.total));
  const lo = Math.min(...values, ...(time ? [] : [0]));
  const hi = Math.max(...values, ...(time ? [] : [0]));
  return values.map((v,i) => ({
    x: 26 + 52 * i,
    y: hi === lo ? 60 : 110 - 100 * (v - lo) / (hi - lo),
  }));
}
