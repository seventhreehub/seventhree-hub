import test from 'node:test';
import assert from 'node:assert/strict';
import {
  meanLabel,
  seasonStats,
  passportSummary,
  personalBests,
  viewport,
  friendlyDay,
} from '../src/myHub/model.mjs';
import { start, receive, display, stop } from '../src/liveMatch/contract.mjs';

test('round once from original points and keep missing results distinct', () => {
  const stats = seasonStats(
    [1, 1, 1, 1.019].map((points) => ({ points, season: 'S' })),
    'S',
  );
  assert.equal(stats.average, 1.005);
  assert.equal(meanLabel(stats), '1.00');
  assert.equal(stats.points, 4.019);
  assert.equal(meanLabel({ points: 0, meetings: 1 }), '0.00');
  assert.equal(meanLabel({ points: null, meetings: 1 }), '—');
  assert.equal(meanLabel({ points: 43, meetings: 3 }), '14.33');
  assert.equal(meanLabel({ points: 1.005, meetings: 1 }), '1.01');
});
test('passport payload includes counts only, with no location or identity disclosure', () => {
  const data = passportSummary(
    ['Australia', ' australia ', 'UK'].map((country) => ({
      club: { name: 'Secret', country },
      entries: [{ day: '2026-03-30', note: 'private' }],
    })),
  );
  assert.deepEqual(data, {
    countries: 2,
    message: 'My SevenThree Hub Track Passport • 3 tracks across 2 countries',
  });
});
test('regional viewport clamps to map bounds, independent of device location', () => {
  assert.deepEqual(viewport({ lon: 180, lat: 90 }, 4), { zoom: 4, x: 300, y: 0 });
  assert.deepEqual(viewport({ lon: 0, lat: 0 }, 4), { zoom: 4, x: 150, y: 150 });
  assert.equal(friendlyDay('2026-03-30'), '30 Mar 2026');
});
test('faster attempts using a different timing method do not count as measured progress', () => {
  const entries = [16000, 14000, 15500].map((ms, i) => ({
    day: '2026-01-0' + (i + 1),
    kind: 'flying',
    track: 'a',
    ms,
    method: i === 1 ? 'electronic' : 'manual',
  }));
  const [g] = personalBests(entries, []);
  assert.deepEqual(
    g.history.map((x) => x.gain),
    [500, 0, 0],
  );
  assert.equal(g.best, 14000);
});
test('live replay cannot revive a cancelled or official event or reveal extra fields', () => {
  const event = {
    fixture: 'x',
    version: 1,
    revision: 3,
    score: '19–21',
    checked: 100,
    expires: 170,
    state: 'provisional',
    first: 'East',
    second: 'West',
    heat: 'unverified',
  };
  const live = receive(start('x', 1), event, 100);
  const final = receive(live, { ...event, state: 'official', revision: 4, checked: 112 }, 112);
  assert.equal(display(final, 115).official, true);
  assert.ok(!('heat' in display(final, 115)));
  assert.equal(receive(final, event, 118), final);
  assert.equal(display(final, 170), null);
  assert.equal(display(receive(stop(), event, 101), 101), null);
});

test('Personal Bests isolate method and context and recalculate after deleting a time', () => {
  const input = [
    ['manual', 'training', 16000],
    ['electronic', 'training', 14000],
    ['manual', 'competition', 13900],
    ['manual', 'training', 15500],
    ['video', 'training', 12500],
  ].map(([method, context, ms], i) => ({
    day: '2026-01-0' + (i + 1),
    kind: 'flying',
    track: 'a',
    method,
    context,
    ms,
  }));
  const [g] = personalBests(input, []);
  assert.deepEqual(
    g.history.map((r) => r.gain),
    [0, 500, 0, 0, 0],
  );
  assert.equal(g.methods.get('manual:training'), 15500);
  assert.equal(g.methods.get('manual:competition'), 13900);
  assert.equal(g.methods.get('electronic:training'), 14000);
  assert.equal(personalBests(input.slice(0, 3), [])[0].methods.get('manual:training'), 16000);
});
