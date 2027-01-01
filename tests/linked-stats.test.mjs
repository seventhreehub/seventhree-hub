import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publishedRecord,loadStats} from '../src/myHub/linkedStats.mjs';
const id='ST-0001';
const claim={status:'approved',claim_id:'review',rider_id:id};
const archive=(extra={},aliases=[])=>[
  'const PUBLIC_ARCHIVE=true;', 'const PUBLIC_LAUNCH=true;',
  'const sourcedRiders = '+JSON.stringify([{id,name:'Example Rider',club:'A',...extra}])+';',
  'const riderIdAliases = '+JSON.stringify(aliases)+';',
  'const allResults = '+JSON.stringify([{event_id:'one',rider_id:id,kind:'heat',points:4},{event_id:'one',rider_id:id,kind:'event',points:16},{event_id:'other',rider_id:'x',kind:'heat',points:3}])+';',
].join('\n');
function load({users=['a','a'],claims=[claim,claim],ids=[id],error=false,read=async()=>archive()}={}){
  const client={auth:{getUser:async()=>({data:{user:{id:users.shift(),email_confirmed_at:'confirmed'}}})},
    rpc:name=>({abortSignal:async()=>({error,data:{stats_my_claim:()=>claims.shift(),stats_public_overlays:()=>({}),
      stats_claimed_rider_ids:()=>ids}[name]()})})};
  return loadStats(client,'a',new AbortController().signal,read);
}
test('approved exact owner and rider only, event and heat totals are distinct',async()=>{
  const {record}=await load();
  assert.equal(record.events,1);assert.equal(record.points,4);assert.equal(record.recent[0].points,16);
  assert.equal(record.name,'Example Rider');
});
test('unlinked, pending, withdrawn and inactive claims do not load the archive',async()=>{
  let reads=0;
  for(const c of [null,{status:'pending'},{status:'rejected'},claim]){
    const r=await load({claims:[c],ids:[],read:()=>{reads++;}});
    assert.ok(!r.record);
  }
  assert.equal(reads,0);
});
test('sign-out, user switch, revocation, identity change and RPC failure fail closed',async()=>{
  for(const options of [{users:['a',null]},{users:['a','b']},{claims:[claim,null]},
    {claims:[claim,{...claim,rider_id:'x'}]},{error:true}])await assert.rejects(load(options));
});
test('no unsupported, held or alias-only profile, no script execution',()=>{
  for(const r of [{sportingRecordOnly:true},{claimSafeguardingHold:true},{id:'other'}])
    assert.equal(publishedRecord(archive(r),id),null);
  assert.equal(publishedRecord(archive({},[[id,'other']]),id),null);
  assert.throws(()=>publishedRecord(archive().replace(' = [',' = alert(1); ['),id));
});
test('owner overlay replaces archive values and only sporting fields are displayed',()=>{
  const r=publishedRecord(archive(),id,{currentClub:'B',debut:2000,seasons:[2000],clubs:[{club:'C',from:2001,ongoing:true}],bio:'Rider',ratingOptOut:true});
  assert.equal(r.club,'B');assert.equal(r.history[0].period,'2001 onwards');assert.ok(!('ratingOptOut' in r));
});
test('anonymous and unconfirmed accounts never request a claim',async()=>{
  for(const user of [{id:'a'},{id:'a',email_confirmed_at:'ok',is_anonymous:true}]){
    let requested=false;
    const client={auth:{getUser:async()=>({data:{user}})},rpc(){requested=true;}};
    await assert.rejects(loadStats(client,'a',new AbortController().signal));
    assert.equal(requested,false);
  }
});
test('an invalid published overlay cannot become a rider card',()=>{
  assert.equal(publishedRecord(archive(),id,{bio:{},clubs:[],seasons:[]}),null);
});
