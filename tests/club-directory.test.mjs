import assert from 'node:assert/strict';
import test from 'node:test';
import { clubsForDirectory } from '../clubDirectory.js';

const clubs = [
  { name: 'Australia', country: 'Australia', region: 'International' },
  { name: 'Le Fevre', country: 'Australia', region: 'South Australia' },
  { name: 'Poland', country: 'Poland', region: 'International' },
  { name: 'Harpagan Zielona Góra', country: 'Poland', region: 'Poland' },
  { name: 'ZKS Zielona Góra', country: 'Poland', region: 'Poland' },
  { name: 'Birmingham', country: 'United Kingdom', region: 'Midlands' },
  { name: 'Coventry', region: 'Midlands' },
  { name: 'Wales', country: 'United Kingdom', region: 'International' },
];

test('overseas directories show clubs in their country and exclude national squads', () => {
  assert.deepEqual(clubsForDirectory(clubs, 'Australia').map(club => club.name), ['Le Fevre']);
  assert.deepEqual(clubsForDirectory(clubs, 'Poland').map(club => club.name),
    ['Harpagan Zielona Góra', 'ZKS Zielona Góra']);
});

test('the UK still groups legacy club rows and its home nations squads by region', () => {
  assert.deepEqual(clubsForDirectory(clubs, 'United Kingdom', 'Midlands').map(club => club.name),
    ['Birmingham', 'Coventry']);
  assert.deepEqual(clubsForDirectory(clubs, 'United Kingdom', 'International').map(club => club.name), ['Wales']);
});
