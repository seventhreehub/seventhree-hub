// Use exactly the same approved ownership and publication surfaces as Stats.
// The website publishes JSON literals in a script. Never execute that script.
export const statsSite='https://seventhree-stats.pages.dev/';
function arrayLiteral(source,name){
  const prefix='const '+name+' = ';
  const lines=source.split('\n').filter(line=>line.startsWith(prefix));
  if(lines.length!==1)throw Error('Unexpected Stats format');
  const value=JSON.parse(lines[0].slice(prefix.length).trim().replace(/;$/,''));
  if(!Array.isArray(value))throw Error('Unexpected Stats data');
  return value;
}
function clubPeriod(x){
  if(x.ongoing)return x.from?x.from+' onwards':'Ongoing';
  if(x.from&&x.to)return x.from===x.to?String(x.from):x.from+'–'+x.to;
  return x.from?'From '+x.from:x.to?'Until '+x.to:x.period||'';
}
export function publishedRecord(source,id,overlay){
  if(!source.includes('const PUBLIC_ARCHIVE=true;')||!source.includes('const PUBLIC_LAUNCH=true;'))return null;
  const matches=arrayLiteral(source,'sourcedRiders').filter(r=>r.id===id);
  if(matches.length!==1||arrayLiteral(source,'riderIdAliases').some(([old])=>old===id))return null;
  const rider=matches[0];
  if(typeof rider.name!=='string'||!rider.name||rider.sportingRecordOnly||rider.claimSafeguardingHold)return null;
  const results=arrayLiteral(source,'allResults').filter(r=>r.rider_id===id);
  const heats=results.filter(r=>r.kind==='heat');
  const scored=heats.filter(r=>Number.isFinite(r.points));
  const history=overlay?overlay.clubs:rider.history||[];
  const seasons=overlay?overlay.seasons:rider.activeSeasons||[];
  const club=overlay?overlay.currentClub:rider.club;
  const debut=overlay?overlay.debut:rider.debutSeason;
  if(!Array.isArray(history)||!Array.isArray(seasons)||seasons.some(y=>!Number.isInteger(y))||
    (club!=null&&typeof club!=='string')||(debut!=null&&!Number.isInteger(debut))||
    (overlay!=null&&typeof overlay.bio!=='string')||
    history.some(x=>typeof x.club!=='string'||typeof clubPeriod(x)!=='string')||
    results.some(r=>typeof r.competition!=='string'&&r.competition!=null))return null;
  return {
    id,name:rider.name,club:club||'Club not confirmed',
    bio:overlay?.bio||'',debut,seasons,
    history:history.map(x=>({club:x.club,period:clubPeriod(x)})),
    events:new Set(results.map(r=>r.event_id)).size,heats:heats.length,
    points:scored.length?scored.reduce((sum,r)=>sum+r.points,0):null,
    recent:results.filter(r=>r.kind==='event').sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,3)
      .map(r=>({competition:r.competition,year:String(r.date||'').slice(0,4),points:Number.isFinite(r.points)?r.points:null})),
  };
}

async function archive(signal){
  const url=statsSite+'profile-data.js';
  const response=await fetch(url,{signal,credentials:'omit',redirect:'error',headers:{Accept:'application/javascript'}});
  if(!response.ok||(response.url&&response.url!==url)||Number(response.headers.get('content-length'))>12000000)throw Error();
  const text=await response.text();
  if(text.length>12000000)throw Error();
  return text;
}
export async function loadStats(client,owner,signal,readArchive=archive){
  if(!owner)return {state:'unlinked'};
  async function check(){
    const {data,error}=await client.auth.getUser();
    if(error||data?.user?.id!==owner||!data.user.email_confirmed_at||data.user.is_anonymous||signal.aborted)throw Error();
  }
  async function rpc(name){
    const {error,data}=await client.rpc(name).abortSignal(signal);
    if(error||signal.aborted)throw Error();
    return data;
  }
  await check();
  const claim=await rpc('stats_my_claim');
  if(!claim||claim.status!=='approved'){
    await check();
    return {state:claim?.status==='pending'?'pending':'unlinked'};
  }
  const id=claim.rider_id;
  if(!claim.claim_id||typeof id!=='string'||!/^[-a-zA-Z0-9_]+$/.test(id))throw Error();
  // The isolated test project has no published catalogue RPC. Fail closed there.
  const active=await rpc('stats_claimed_rider_ids');
  if(!Array.isArray(active)||!active.includes(id))return {state:'unavailable'};
  const source=await readArchive(signal);
  const [overlays,latest,ids]=await Promise.all(['stats_public_overlays','stats_my_claim','stats_claimed_rider_ids'].map(rpc));
  await check();
  if(latest?.status!=='approved'||latest.rider_id!==id||latest.claim_id!==claim.claim_id||
      !Array.isArray(ids)||!ids.includes(id)||!overlays||Array.isArray(overlays)||typeof overlays!=='object')throw Error();
  const record=publishedRecord(source,id,Object.hasOwn(overlays,id)?overlays[id]:null);
  return record?{state:'linked',record}:{state:'unavailable'};
}
