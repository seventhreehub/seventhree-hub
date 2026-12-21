import test from 'node:test';
import assert from 'node:assert/strict';
import { start, stop, receive, display } from '../src/liveMatch/contract.mjs';
const row = {
  fixture: 'f',
  version: 3,
  first: 'A',
  second: 'B',
  score: '42 – 38',
  revision: 2,
  state: 'provisional',
  checked: 100,
  expires: 500,
};
const initial = start('f', 3),
  live = receive(initial, row, 100);
test('quiet rechecks renew freshness without adding a notification or forwarding private fields', () => {
  const duplicate = receive(live, { ...row, checked: 120, report: 'secret', riders: ['private'] }, 120);
  assert.deepEqual(display(duplicate, 120), {
    fixture: 'f',
    revision: 2,
    first: 'A',
    second: 'B',
    score: '42 – 38',
    official: false,
    deadline: 180,
  });
  assert.equal(display(duplicate, 180), null);
  assert.equal(display(receive(initial, { ...row, expires: 110 }, 100), 111), null);
});
test('out of order, conflicts and stale delivery fail safely', () => {
  assert.equal(receive(live, { ...row, revision: 1 }, 101), live);
  assert.equal(receive(live, { ...row, checked: 99, revision: 3 }, 101), live);
  for (const unsafe of [
    null,
    { ...row, score: 'secret' },
    { ...row, version: 4 },
    { ...row, score: '44-36' },
    { ...row, state: 'draft' },
    { ...row, fixture: 'g' },
  ])
    assert.deepEqual(receive(live, unsafe, 110), stop());
  assert.deepEqual(receive(initial, row, 161), stop());
});
test('cancellation and official publication are terminal for this subscription', () => {
  const final = receive(live, { ...row, revision: 3, state: 'official', score: '91-89' }, 101);
  assert.equal(display(final, 110).official, true);
  assert.equal(receive(final, row, 110), final);
  assert.deepEqual(receive(stop(), row, 110), stop());
});
