import assert from 'node:assert/strict';
import test from 'node:test';
import { adjustStandingsPoints, parseStandingsPoints } from '../standingsPoints.js';

test('standings accept signed decimal points and local decimal separators', () => {
  for (const [input, points] of [
    [' 2.5 ', 2.5],
    ['-1,125', -1.125],
    ['.5', 0.5],
    ['-,25', -0.25],
    [0, 0],
    ['2147483647', 2147483647],
    ['-2147483648', -2147483648],
  ]) {
    assert.equal(parseStandingsPoints(input), points, String(input));
  }
});

test('standings reject malformed, excessive-precision and out-of-range values', () => {
  for (const input of [
    '', '   ', '1.2345', '1,23.4', '1e2', 'Infinity', '2147483647.001', '-2147483648.001',
  ]) {
    assert.equal(parseStandingsPoints(input), null, input);
  }
});

test('incrementing and decrementing a standing preserves thousandths', () => {
  assert.equal(adjustStandingsPoints('2.125', 1), 3.125);
  assert.equal(adjustStandingsPoints(0.001, -1), -0.999);
  assert.equal(adjustStandingsPoints(-0.125, 1), 0.875);
  assert.equal(adjustStandingsPoints(2147483647, 1), null);
  assert.equal(adjustStandingsPoints(-2147483648, -1), null);
});
