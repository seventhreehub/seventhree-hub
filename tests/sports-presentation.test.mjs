import test from 'node:test';
import assert from 'node:assert/strict';
import {DARK, LIGHT} from '../src/mobilePalette.mjs';
import {contrastRatio} from '../src/mobileQuality.mjs';
import {compactSportsLayout, scoreCaption, standingsLayout} from '../src/sportsPresentation.mjs';

test('fixture rows stack for narrow displays and enlarged text', () => {
  assert.equal(compactSportsLayout(320, 1), true);
  assert.equal(compactSportsLayout(390, 1), false);
  assert.equal(compactSportsLayout(390, 1.6), true);
  assert.equal(compactSportsLayout(768, 1.6), false);
});

test('empty fixtures have no result label and live scores remain provisional', () => {
  assert.equal(scoreCaption(false, ''), '');
  assert.equal(scoreCaption(true, ''), 'Live · provisional');
  assert.equal(scoreCaption(true, '42–42'), 'Live · provisional');
  assert.equal(scoreCaption(false, '42–42'), 'Final result');
});

test('standings reserve space for the longest exact score without changing tied rows', () => {
  const rows = Object.freeze(['3.500', '3.500', '-0.125'].map((league_points,i) =>
    Object.freeze({position:[1,1,3][i], league_points})));
  const regular = standingsLayout(390, 1, rows);
  assert.ok(regular.pointsWidth > standingsLayout(390, 1, rows.slice(0,2)).pointsWidth);
  assert.equal(regular.stacked, false);
  assert.equal(standingsLayout(320, 1, rows).stacked, true);
  assert.equal(standingsLayout(390, 1.6, rows).stacked, true);
  assert.equal(standingsLayout(768, 1.6, rows).stacked, false);
});

for (const palette of [DARK, LIGHT]) {
  test(palette.mode+' sports text meets 4.5 to 1 on opaque panels', () => {
    for (const panel of ['bg','surface','surfaceElevated','highlight']) {
      for (const text of ['white','muted','accent','green','red']) {
        assert.ok(contrastRatio(palette[text],palette[panel]) >= 4.5, text+' on '+panel);
      }
    }
    assert.ok(contrastRatio(palette.onPrimary,palette.primary) >= 4.5);
  });
}
