import {Buffer} from 'node:buffer';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renewableSubmission} from '../src/scoring/drafts.mjs';

const read=name=>readFileSync(name,'utf8');
test('SH-04/05 app shares only app routes and cannot supply audit actors',()=>{
  const app=read('App.js');
  assert.doesNotMatch(app,/stripedsnipe17|recordAuditLog|from\('audit_logs'\)\.insert/);
  assert.match(app,/Open in SevenThree Hub: \$\{deepLink\}/);
  assert.match(read('supabase/migrations/20261227120000_server_audit.sql'),/revoke insert,update,delete,truncate/);
});
test('SH-11–14 release previews, player, covers and external links',()=>{
  assert.match(read('src/myHub/MyHub.js'),/EXPO_PUBLIC_INTERNAL_ROADMAP === '1' && page/);
  assert.match(read('src/featured/Featured.js'),/post.format === 'youtube' && canEmbed/);
  assert.doesNotMatch(read('src/featured/FeaturedEditor.js'),/thumbnail_url|approvedYouTubeCover/);
  assert.match(read('src/resources/FixtureReports.js'),/new URL\(url\).hostname/);
});
test('SH-17/20/21/22 push, claims, lookups and journal errors',()=>{
  assert.match(read('supabase/functions/send-push/index.ts'),/Array.isArray\(ev.participating_club_ids\)/);
  assert.match(read('supabase/functions/delete-account/index.ts'),/test\(claims.session_id\)/);
  assert.match(read('App.js'),/now - cached.last < 1100/);
  assert.match(read('src/myHub/MyHub.js'),/result.error.code === '22007'/);
});
const sub='40000000-0000-4000-8000-000000000001';
const session=id=>({user:{id:sub},access_token:'x.'+Buffer.from(JSON.stringify({sub,session_id:id})).toString('base64url')+'.y'});
test('SH-15 renew once, recheck, reuse command, reject a different session',async()=>{
  const original=session(sub);
  const cmd={request_id:'synthetic'};
  let calls=0;
  const options={session:original,current:()=>original,renew:async()=>session(sub),check:async()=>({state:'ready'}),
    send:async(_,args)=>{assert.equal(args,cmd);return ++calls===1?{error:{status:401}}:{data:true};}};
  assert.deepEqual(await renewableSubmission(options).send(cmd),{data:true});
  assert.equal(calls,2);
  calls=0;
  const rejected=await renewableSubmission({...options,renew:async()=>session(sub.slice(0,-1)+'2')}).send(cmd);
  assert.equal(rejected.error.status,403);
  assert.equal(calls,1);
  let tries=0;
  const locked=renewableSubmission({...options,check:async()=>({status:401,state:'denied'}),renew:async()=>{tries++;return original;}});
  assert.equal((await locked.authorize()).state,'denied');
  assert.equal(tries,1);
});
