import assert from 'node:assert/strict';
import test from 'node:test';
import {boundedMatchRequest,captureMatchRevisions,isStaleScoreError,prepareScoreRequest} from '../matchEdits.mjs';

const original={id:'fixture-a',score_revision:4,fixture_revision:2};
const fields={live:true,mode:'team',summary:'22–20',riders:[],report:null,reason_text:null};

test('refresh does not move an editor to a newer score or fixture revision',()=>{
  const base=captureMatchRevisions(original);
  const refreshed={...original,score_revision:5,fixture_revision:3};
  assert.deepEqual(base,{event:refreshed.id,expected_score:4,expected_fixture:2});
  assert.equal(captureMatchRevisions({id:'older-server'}),null);
});

test('an unconfirmed save retries with the same reference and exact original payload',()=>{
  let next=0;
  const makeId=()=>String(++next);
  const base=captureMatchRevisions(original);
  const initial=prepareScoreRequest(base,fields,null,makeId);
  assert.equal(prepareScoreRequest(base,{...fields},initial,makeId),initial);
  assert.equal(next,1);
  const amended=prepareScoreRequest(base,{...fields,summary:'24–21'},initial,makeId);
  assert.equal(amended.args.request_id,'2');
  assert.equal(amended.args.expected_score,4);
  assert.equal(prepareScoreRequest({...base,expected_score:5},fields,initial,makeId).args.request_id,'3');
});

test('a network interruption stops waiting without silently generating a second write',async()=>{
  let calls=0;
  await assert.rejects(boundedMatchRequest(signal=>new Promise((_, reject)=>{
    calls++;
    signal.addEventListener('abort',()=>reject(new Error('interrupted')),{once:true});
  }),5),/interrupted/);
  assert.equal(calls,1);
  assert.equal(isStaleScoreError({code:'40001'}),true);
  assert.equal(isStaleScoreError({message:'offline'}),false);
});
