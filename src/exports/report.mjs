export function spreadsheetValue(value) {
  const text=String(value ?? '');
  const safe=typeof value!=='number' && /^[\s\u0000-\u001f]*[=+@-]/u.test(text) ? "'"+text : text;
  return '"'+safe.replaceAll('"','""')+'"';
}

export const toCsv = (columns,rows) => [columns,...rows].map(row=>row.map(spreadsheetValue).join(',')).join('\r\n')+'\r\n';

const html = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function printable(report) {
  const header = report.columns.map(value=>'<th scope="col">'+html(value)+'</th>').join('');
  const rows = report.rows.map(row=>'<tr>'+row.map(value=>'<td>'+html(value)+'</td>').join('')+'</tr>').join('');
  return '<!doctype html><html lang="en-GB"><meta charset="utf-8"><title>'+html(report.title)+'</title>'+
    '<style>body{font:14px system-ui;color:#191b1e;margin:35px}h1{font-size:22px}table{width:100%;border-collapse:collapse}'+
    'th,td{text-align:left;padding:8px;border-bottom:1px solid #aaa}thead{display:table-header-group}tr{break-inside:avoid}p{white-space:pre-wrap}</style>'+
    '<header>SevenThree Hub</header><h1>'+html(report.title)+'</h1><p>'+html(report.subtitle)+'</p>'+
    '<table><thead><tr>'+header+'</tr></thead><tbody>'+rows+'</tbody></table>'+
    (report.note ? '<p>'+html(report.note)+'</p>' : '')+'</html>';
}

export function shareText(report, approvedNote='') {
  return [report.title,report.subtitle,...report.rows.map(row=>row.filter(value=>value!==null && value!=='').join(' · ')),
    approvedNote,report.url].filter(Boolean).join('\n');
}

export function weekendSchedule(fixtures, trackDate, today = new Date()) {
  const daysFromMonday=(today.getDay()+6)%7;
  const monday = new Date(today.getFullYear(),today.getMonth(),today.getDate()-daysFromMonday);
  const saturday = new Date(monday.getFullYear(),monday.getMonth(),monday.getDate()+5);
  const sunday = new Date(monday.getFullYear(),monday.getMonth(),monday.getDate()+6);
  const ymd = date=>[date.getFullYear(),date.getMonth()+1,date.getDate()].map((value,i)=>String(value).padStart(i?2:4,'0')).join('-');
  const eligible = new Set([ymd(saturday),ymd(sunday)]);
  return fixtures.filter(f=>f.event_timestamp && f.event_timezone && !f.timezone_review_reason
    && Date.parse(f.event_timestamp)>=today.getTime() && eligible.has(trackDate(f)));
}

export function legacyResultRows(fixture, clubs, clubNames) {
  if (fixture.score_mode==='individual' && Array.isArray(fixture.individual_scores)) {
    return fixture.individual_scores.filter(row=>typeof row.points==='number' && Number.isFinite(row.points))
      .map((row,i)=>['Rider '+(i+1),row.points]);
  }
  const summary=fixture.result_summary || '';
  const teamRows=clubs.filter(c=>clubNames.includes(c.name)).map(club=>{
    const escaped=club.name.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&');
    const score=summary.match(new RegExp('(?:^|[\\s,;–—-])'+escaped+'\\s*:?\\s+(\\d{1,4}(?:[.,]\\d{1,3})?)(?=$|[\\s,;–—-])','iu'));
    return score?[club.name,Number(score[1].replace(',','.'))]:null;
  }).filter(Boolean);
  return teamRows.length===clubNames.length && teamRows.length>=2 ? teamRows : [];
}

export function graphicRows(report, rows) {
  const scoreIndex = report.columns.findIndex(column => /^(score|points|race points|total points)$/i.test(column));
  return rows.map(row => ({
    label: row.filter((value,index) => index!==scoreIndex && value!=null && value!=='').join(' · '),
    score: scoreIndex>=0 && row[scoreIndex]!=null ? String(row[scoreIndex]) : '',
    logo: report.logos?.[row[0]] || null,
  }));
}
