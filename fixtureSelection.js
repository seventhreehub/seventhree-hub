// Pure selection logic; no network requests or device dependencies.
export function selectHomeFixture(events,clubIds,goingIds,guest,now){
  const clubs=new Set(clubIds.filter(Boolean));
  const going=new Set(goingIds);
  return events.filter(match=>{
    const start=match.event_timestamp?new Date(match.event_timestamp).getTime():NaN;
    return match.event_type==='match'&&Number.isFinite(start)&&start>=now&&
      (guest||going.has(match.id)||clubs.has(match.club_id)||(match.participating_club_ids||[]).some(id=>clubs.has(id)));
  }).sort((a,b)=>new Date(a.event_timestamp).getTime()-new Date(b.event_timestamp).getTime())[0]||null;
}
