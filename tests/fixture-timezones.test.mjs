import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultFixtureZone, fixtureCalendar, fixtureDisplay, legacyTrackLabel, reminderSlots,
  trackYear, trackMonth, wallCandidates, wallInput, wallFromInstant, zoneOptions } from '../fixtureTimes.mjs';

const london='Europe/London', warsaw='Europe/Warsaw', adelaide='Australia/Adelaide', perth='Australia/Perth';
const at=(day,time,zone)=>wallCandidates(wallInput(day,time),zone).map(x=>x.toISOString());
const event=(stamp,zone)=>({id:'test-id',title:'Fixture; scoring, etc.',event_timestamp:stamp,event_timezone:zone,venue:'Track\n(no private details)'});

test('UK winter and BST represent one instant for viewers in Warsaw and Adelaide',()=>{
  assert.deepEqual(at('2027-01-03','13:00',london),['2027-01-03T13:00:00.000Z']);
  const [summer]=at('2027-07-04','13:00',london);
  assert.equal(summer,'2027-07-04T12:00:00.000Z');
  assert.equal(fixtureDisplay(event(summer,london),london).local,null);
  assert.match(fixtureDisplay(event(summer,london),london).track,/13:00 BST/);
  const viewer=fixtureDisplay(event(summer,london),warsaw);
  assert.match(viewer.local,/14:00/);
  assert.match(fixtureDisplay(event(summer,london),adelaide).local,/21:30/);
});

test('Adelaide daylight and fractional offsets; Perth is independent',()=>{
  assert.equal(at('2027-01-03','13:00',adelaide)[0],'2027-01-03T02:30:00.000Z');
  assert.equal(at('2027-07-04','13:00',adelaide)[0],'2027-07-04T03:30:00.000Z');
  assert.equal(at('2027-01-03','13:00',perth)[0],'2027-01-03T05:00:00.000Z');
  assert.match(fixtureDisplay(event('2027-01-03T02:30Z',adelaide),london).track,/13:00 (ACDT|GMT\+10:30)/);
  assert.match(fixtureDisplay(event('2027-01-03T02:30Z',adelaide),london).local,/02:30 GMT/);
});

test('dates cross midnight and a calendar year; archive grouping follows the track',()=>{
  const match=event('2026-12-31T15:30Z',adelaide);
  const view=fixtureDisplay(match,london);
  assert.match(view.track,/1 Jan 2027/);
  assert.match(view.local,/31 Dec 2026/);
  assert.equal(trackMonth(match),'January 2027');
  assert.equal(trackYear(match),2027);
  assert.match(fixtureDisplay(match,perth).local,/31 Dec 2026/);
  assert.equal(trackYear(match),2027);
});

test('reject skipped starts and make repeated starts explicit on both continents',()=>{
  assert.deepEqual(at('2026-03-29','01:30',london),[]);
  assert.deepEqual(at('2026-10-25','01:30',london),['2026-10-25T00:30:00.000Z','2026-10-25T01:30:00.000Z']);
  assert.deepEqual(at('2026-10-04','02:30',adelaide),[]);
  assert.deepEqual(at('2026-04-05','02:30',adelaide),['2026-04-04T16:00:00.000Z','2026-04-04T17:00:00.000Z']);
  assert.equal(wallInput('2026-02-30','13:00'),null);
  assert.equal(wallInput('2026-02-28','24:00'),null);
});

test('manual override wins over the host, which takes precedence over its competition',()=>{
 const club={track_timezone:adelaide},league={fixture_timezone:london};
 assert.equal(defaultFixtureZone(club,league),adelaide);
 assert.equal(defaultFixtureZone(club,league,perth),perth);
 assert.equal(defaultFixtureZone(null,league),london);
 assert.equal(defaultFixtureZone(null,null),undefined);
 assert.ok(zoneOptions([warsaw]).some(x=>x.id===warsaw&&x.label.includes('Warsaw')));
});

test('UTC exports and reminder offsets agree across viewer changes and DST',()=>{
 const match=event('2026-10-25T01:30Z',london);
 const wall=wallFromInstant(match.event_timestamp,london);
 assert.equal(legacyTrackLabel(wall),'Sun 25 Oct 2026 • 01:30');
 assert.ok(wallCandidates(wall,london).some(x=>+x===Date.parse(match.event_timestamp)));
 const file=fixtureCalendar(match,new Date('2026-10-20T00:00Z'));
 assert.match(file,/DTSTART:20261025T013000Z\r\n/);
 assert.ok(file.includes('SUMMARY:Fixture\\; scoring\\, etc.'));
 assert.equal(reminderSlots(match.event_timestamp,Date.parse('2026-10-22T00:00Z'))[0].when,Date.parse('2026-10-24T01:30Z'));
 assert.equal(fixtureCalendar({...match,event_timezone:null}),null);
 assert.equal(fixtureDisplay({...match,event_timezone:null,event_date:'Legacy label'},adelaide).compact,'Legacy label');
});
