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
  const maxPoints=rows.reduce((best,r)=>Math.max(best,Number(r.league_points)||0),0);
  return {stacked, pointsWidth, playedWidth,maxPoints};
}

// Only unambiguous two-team integer summaries become a two-column scoreboard.
// Free-form summaries and individual championship scores remain untouched.
export function matchPresentation({ live = false, summary, paired = false, past = false } = {}) {
  const raw = typeof summary === 'string' ? summary : summary == null ? '' : String(summary);
  const result = raw.trim() ? raw : '';
  const parts = paired && result.match(/^\s*(\d{1,4})\s*[-–:]\s*(\d{1,4})\s*$/);
  return {
    status: live ? 'Live · provisional' : result ? 'Final result' : past ? 'Result pending' : 'Upcoming',
    scores: parts ? [parts[1], parts[2]] : null,
    summary: result,
    live: Boolean(live),
  };
}
