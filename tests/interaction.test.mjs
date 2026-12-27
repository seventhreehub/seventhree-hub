import test from 'node:test';
import assert from 'node:assert/strict';
import { scrollMemory, sectionPath, isBackSwipe } from '../src/interaction.mjs';
test('root lists retain position separately and account trees never share offsets', () => {
  const memory = scrollMemory(2);
  const path = (id) => sectionPath('directory', { directory: ['Australia', id] });
  memory.remember(path(null), 426);
  assert.equal(memory.restore(path('club')), 0);
  assert.equal(memory.restore(path(null)), 426);
  assert.equal(scrollMemory().restore(path(null)), 0);
  memory.remember('home', -5);
  memory.remember('matches', 640);
  assert.equal(memory.restore('home'), 0);
  assert.equal(memory.restore(path(null)), 0);
});
test('dismissal requires a deliberate rightward edge swipe, not a vertical scroll or tap', () => {
  const point = (pageX, pageY) => ({ pageX, pageY });
  assert(isBackSwipe(point(10, 90), point(120, 98)));
  for (const end of [point(13, 90), point(130, 190), point(0, 90), point(55, 91)])
    assert(!isBackSwipe(point(12, 90), end));
  assert(!isBackSwipe(point(60, 90), point(220, 91)));
  assert(!isBackSwipe(null, point(220, 91)));
});
