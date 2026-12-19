export const templates = {
  'Single final': [['Final','final']],
  'Semi-finals and final': [['Semi-finals','semi_final'],['Final','final']],
  'Qualifiers, semi-finals and final': [['Qualifiers','qualifier'],['Semi-finals','semi_final'],['Final','final']],
  'Aggregate points': [['Aggregate meetings','preliminary'],['Final classification','final']],
  'Groups and finals': [['Groups','qualifier'],['Final','final']],
  'Custom championship': [],
};

export const routeMethods = {
  manual:'Manual confirmation', direct:'Direct qualification', seeded:'Seeded entries',
  position:'Finishing position in one meeting', points:'Highest meeting points',
  aggregate:'Sum of points across selected meetings', overall_ranking:'Best points across qualifying groups',
  run_off:'Official run-off position',
};

export function scheduleStatus(meeting, fixture, official, now = Date.now()) {
  if (meeting.status === 'cancelled') return 'Cancelled';
  if (meeting.status === 'postponed') return 'Postponed';
  if (official) return 'Official result';
  if (fixture?.is_live) return 'Live · provisional scores';
  if (fixture?.event_timestamp && Date.parse(fixture.event_timestamp) < now) return 'Awaiting official result';
  return 'Scheduled';
}

export function currentResults(revisions) {
  const latest = new Map();
  for (const revision of revisions) {
    if (revision.revision > (latest.get(revision.meeting_id)?.revision || 0)) latest.set(revision.meeting_id, revision);
  }
  return latest;
}

export function resultRows(draws, values) {
  return draws.map(draw => {
    const stored = values[draw.entry_id] || {};
    const outcome = stored.outcome || 'finished';
    const position = String(stored.position ?? '').trim();
    const points = String(stored.points ?? '').trim();
    if (outcome === 'finished' && !/^[1-9]\d{0,2}$/.test(position)) throw new Error('Enter an official finishing position for every finisher.');
    if (points && !/^-?\d{1,7}(\.\d{1,3})?$/.test(points)) throw new Error('Use a number with up to three decimal places for points.');
    return {entry_id:draw.entry_id,outcome,finishing_position:outcome==='finished' ? Number(position) : null,points:points ? Number(points) : null};
  });
}

export function publicationRequest() {
  return globalThis.crypto?.randomUUID?.() || 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, char => {
    const digit = Math.floor(Math.random() * 16);
    return (char==='x' ? digit : (digit&3)|8).toString(16);
  });
}

// Mirror publication prerequisites for guidance. The status RPC is authoritative.
export function categoryProgress(data) {
  return (data.categories||[]).map(category=>{
    const rounds=(data.stages||[]).filter(r=>r.category_id===category.id).sort((a,b)=>a.stage_no-b.stage_no);
    const entries=(data.entries||[]).filter(e=>e.category_id===category.id);
    const missing=[];
    if (!rounds.length) missing.push('Add a competition format');
    rounds.forEach((round,index)=>{
      if (!data.meetings?.some(m=>m.stage_id===round.id)) missing.push('Schedule '+round.title);
      const routes=(data.routes||[]).filter(r=>r.target_stage_id===round.id);
      if (index && !routes.length) missing.push('Choose how riders or teams reach '+round.title);
      for (const route of routes) {
        const links=(data.route_sources||[]).filter(s=>s.route_id===route.id);
        if (!links.length && !['manual','seeded','direct'].includes(route.method)) missing.push('Choose source meetings for '+route.title);
        if (links.some(s=>!rounds.slice(0,index).some(r=>data.meetings?.some(m=>m.stage_id===r.id && m.id===s.source_meeting_id)))) {
          missing.push('Use earlier rounds for '+route.title);
        }
      }
    });
    return {category,rounds,entries:entries.length,missing};
  });
}

export function toggleChoice(current, id) {
  return current.includes(id) ? current.filter(item=>item!==id) : [...current,id];
}
