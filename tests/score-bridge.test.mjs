import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreBridge } from '../release/live-reference/bridge.mjs';
const fixture = '10000000-0000-4000-9000-000000000000';
const config = { fixture, version: 1, platform: 'ios', generation: 2, gates: { ios: true } };
const row = {
  fixture,
  version: 1,
  revision: 1,
  checked: 100,
  expires: 200,
  state: 'provisional',
  first: 'East',
  second: 'West',
  score: '4–6',
  private: 'excluded',
};
test('native bridge defaults off and limits content and destination to the cleared fixture', () => {
  assert.equal(scoreBridge({ ...config, platform: 'android' }).project(row, 2, 100), null);
  const bridge = scoreBridge(config);
  assert.equal(bridge.project(row, 1, 100), null);
  const first = bridge.project(row, 2, 100);
  assert.equal(first.command, 'start');
  assert.equal(first.url, 'seventhreehub://match/' + fixture);
  assert.deepEqual(Object.keys(first.content).sort(), [
    'deadline',
    'first',
    'official',
    'revision',
    'score',
    'second',
  ]);
  assert.equal(bridge.project(row, 2, 100), null);
  assert.equal(bridge.project({ ...row, state: 'official', revision: 2 }, 2, 101).command, 'finish');
  assert.equal(bridge.project(row, 2, 101), null);
});
test('a cancelled or expired Android subscription cannot resume on a late response', () => {
  for (const cancel of [true, false]) {
    const bridge = scoreBridge({ ...config, platform: 'android', gates: { android: true } });
    assert.equal(bridge.project(row, 2, 100).command, 'start');
    assert.equal(
      (cancel ? bridge.cancel() : bridge.project({ ...row, checked: 165 }, 2, 165)).command,
      'clear',
    );
    assert.equal(bridge.project({ ...row, checked: 166 }, 2, 166), null);
  }
});
