import {test} from 'node:test';
import assert from 'node:assert/strict';
import {perMeeting,chartCoordinates} from '../src/trackMetrics.mjs';
test('meeting averages retain adjustments and distinguish zero from missing',()=>{
  assert.equal(perMeeting('6.5',2),'3.25');
  assert.equal(perMeeting(-1,2),'-0.50');
  assert.equal(perMeeting(0,2),'0.00');
  for(const pair of [[null,2],['',2],[3,0],[3,null],['TBC',3]])assert.equal(perMeeting(...pair),null);
});
test('chart centres single and flat times, and preserves event order',()=>{
  assert.equal(chartCoordinates([{total:100}],true)[0].y,60);
  assert.deepEqual(chartCoordinates([{total:1},{total:1}],true).map(p=>p.y),[60,60]);
  assert.deepEqual(chartCoordinates([{total:2},{total:1},{total:4}],false),[{x:26,y:60},{x:78,y:85},{x:130,y:10}]);
});
