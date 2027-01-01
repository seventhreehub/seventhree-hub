import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newsExcerpt,categories} from '../src/newsDisplay.mjs';
test('all publishing categories retained and cancellations never shortened',()=>{
  assert.deepEqual(categories,['General','Rules','Events','Cancellations']);
  assert.equal(newsExcerpt({category:'Cancellations',body:'Important\n'.repeat(100)}),null);
});
test('short notices stay complete and long previews stop at a word boundary',()=>{
  assert.equal(newsExcerpt({body:'Meet at the gate.'}),null);
  const preview=newsExcerpt({body:'Northfield '.repeat(30)});
  assert.match(preview,/Northfield…$/);
  assert.ok(preview.length<=171);
  assert.equal(newsExcerpt({body:'One\nTwo\nThree\nFour\nFive'}),'One\nTwo\nThree…');
  assert.ok(!newsExcerpt({body:'🚴'.repeat(200)}).includes('\ud83d…'));
});
