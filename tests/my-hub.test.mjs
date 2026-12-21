import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  directory,
  passport,
  personalBests,
  milliseconds,
  validDay,
  seasonStats,
} from '../src/myHub/model.mjs';
import { refreshReads } from '../src/mobileQuality.mjs';

const clubs = [
  { id: 1, country: 'Australia', track_address: 'The Oval' },
  { id: 2, country: 'Australia', track_address: ' the  oval ' },
  { id: 3, country: 'Poland', track_address: 'The Oval' },
];
test('passport counts shared venues once and distinguishes verified appearances', () => {
  const visit = { track: 1, day: '2026-04-01', kind: 'trained' };
  const rows = passport(
    [visit, visit, { ...visit, track: 3 }],
    [
      { track: 2, day: '2026-07-22', meeting: 2 },
      { track: null, day: '2026-01-01' },
    ],
    clubs,
  );
  assert.equal(rows.length, 2);
  assert.equal(rows[0].first, visit.day);
  assert.equal(rows[0].latest, '2026-07-22');
  assert.ok(rows[0].entries[0].verified);
  assert.equal(rows[0].entries[1].verified, undefined);
});
test('a club away from its home venue cannot move a map pin', () => {
  const e = { club_id: 1, venue: 'The Oval', venue_lat: -35, venue_lng: 138 };
  assert.deepEqual(directory(clubs, [e])[0].coords, { lat: -35, lon: 138 });
  assert.ok(!directory(clubs, [{ ...e, venue: 'Away' }])[0].coords);
  assert.ok(!directory(clubs, [e, { ...e, venue_lat: -36 }])[0].coords);
});
test('personal measurements require valid dates and positive milliseconds', () => {
  for (const s of ['', '14s', '1.2345', '1e2', '-9', 'NaN', '0', '2147483.648'])
    assert.equal(milliseconds(s), null);
  assert.equal(milliseconds('14,085'), 14085);
  assert.ok(validDay('2024-02-29'));
  assert.ok(!validDay('2026-02-29'));
});
test('track and category bests retain slower attempts and only count actual improvements', () => {
  const items = [16300, 15890, 16000, 15500].map((ms, i) => ({
    ms,
    day: '2026-01-0' + (i + 1),
    track: 1,
    kind: 'standing',
  }));
  const rows = personalBests(
    [...items, { ...items[0], track: 3 }, { ...items[0], kind: 'four' }],
    clubs,
  );
  assert.equal(rows.length, 3);
  assert.equal(rows[0].best, 15500);
  assert.deepEqual(
    rows[0].history.map((r) => r.gain),
    [390, 0, 410, 0],
  );
});
test('stats never turn missing scores into zero, or combine seasons', () => {
  const a = { season: '2025/26', points: 0, competition: 'A', day: '2026-01-01' };
  const items = [
    { ...a, points: 2.125, day: '2026-02-03', competition: 'B' },
    a,
    { ...a, season: '2027', points: 15 },
  ];
  const r = seasonStats(items, a.season);
  assert.equal(r.meetings, 2);
  assert.equal(r.average, 1.063);
  assert.deepEqual(
    r.progression.map((p) => p.total),
    [0, 2.125],
  );
  assert.equal(seasonStats(items, a.season, 'A').points, 0);
  assert.equal(seasonStats([], a.season).points, null);
  assert.equal(seasonStats([...items, { ...a, points: null }], a.season).average, null);
});
test('personal refresh excludes unrelated lists and guest subscriptions', () => {
  assert.deepEqual(refreshReads('personal', false), ['directory', 'events']);
  assert.deepEqual(refreshReads('personal', true), [
    'identity',
    'directory',
    'events',
    'followedClubs',
    'matchFollows',
  ]);
});
