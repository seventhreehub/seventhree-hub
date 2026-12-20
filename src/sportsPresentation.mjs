// Choose the layout from available space. Never split a free-text score into teams.
export function compactSportsLayout(width, fontScale) {
  return width < 360 * Math.max(1, fontScale);
}

export function scoreCaption(live, summary) {
  if (live) return 'Live · provisional';
  return summary ? 'Final result' : '';
}

export function standingsLayout(width, fontScale, rows) {
  const scale = Math.max(1, fontScale);
  const digits = rows.reduce((max, row) => Math.max(max, String(row.league_points ?? '').length), 3);
  const pointsWidth = Math.ceil((digits * 12 + 10) * scale);
  const playedWidth = Math.ceil(40 * scale);
  const stacked = width < 86 + 157 * scale + pointsWidth + playedWidth;
  return {stacked, pointsWidth, playedWidth};
}
