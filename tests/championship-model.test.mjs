import assert from 'node:assert/strict';
import {test} from 'node:test';
import {currentResults, resultRows, scheduleStatus, templates} from '../src/championships/model.mjs';
import {fixtureDisplay, wallCandidates, wallInput} from '../fixtureTimes.mjs';

test('templates describe stages without inventing points or meeting counts',()=>{
  assert.deepEqual(templates['Single final'],[['Final','final']]);
  assert.deepEqual(templates['Custom championship'],[]);
});
test('official revisions are independent and a correction replaces only the displayed result',()=>{
  const result=currentResults([{meeting_id:'a',revision:2},{meeting_id:'a',revision:1},{meeting_id:'b',revision:1}]);
  assert.equal(result.get('a').revision,2);
  assert.equal(result.get('b').revision,1);
});
test('official result rows preserve fractional scores, joint places, and absent entries',()=>{
  assert.deepEqual(resultRows([{entry_id:'a'},{entry_id:'b'},{entry_id:'c'}],{
    a:{position:'1',points:'7.125'},b:{position:'1',points:'7.125'},c:{outcome:'absent'},
  }), [
    {entry_id:'a',outcome:'finished',finishing_position:1,points:7.125},
    {entry_id:'b',outcome:'finished',finishing_position:1,points:7.125},
    {entry_id:'c',outcome:'absent',finishing_position:null,points:null},
  ]);
  assert.throws(()=>resultRows([{entry_id:'a'}],{a:{position:1,points:'1.9999'}}));
});
test('live, cancelled, postponed and official statuses are distinguishable',()=>{
  assert.match(scheduleStatus({status:'scheduled'},{is_live:true},false),/provisional/);
  assert.equal(scheduleStatus({status:'postponed'},null,false),'Postponed');
  assert.equal(scheduleStatus({status:'cancelled'},null,false),'Cancelled');
  assert.equal(scheduleStatus({status:'scheduled'},null,true),'Official result');
});
test('Adelaide track time and UK local time can fall in different calendar years',()=>{
  const fixture={event_timestamp:'2026-12-31T14:30:00Z',event_timezone:'Australia/Adelaide'};
  const label=fixtureDisplay(fixture,'Europe/London');
  assert.match(label.track,/2027/);
  assert.match(label.local,/2026/);
  assert.equal(wallCandidates(wallInput('2027-10-03','02:15'),'Australia/Adelaide').length,0);
});
