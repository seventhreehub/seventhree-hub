import assert from 'node:assert/strict';
import test from 'node:test';
import {filterClubEvents, membershipError, membershipRoleOptions, toggleClubRole} from '../src/clubs/administration.mjs';

test('scoped rosters only offer role changes their authority can make', () => {
  const rider = {user_id:'member',roles:['rider']};
  assert.deepEqual(membershipRoleOptions(rider,'delegate',{}),['rider','volunteer','spectator']);
  assert.deepEqual(membershipRoleOptions(rider,'secretary',{secretary:true}),['rider','volunteer','spectator','manager']);
  assert.deepEqual(membershipRoleOptions(rider,'member',{globalAdmin:true}),[]);
  assert.deepEqual(membershipRoleOptions({...rider,roles:['manager']},'delegate',{}),[]);
  assert.deepEqual(membershipRoleOptions({...rider,roles:['club_secretary']},'secretary',{secretary:true}),[]);
});

test('changing membership tags keeps an ordinary fallback and leaves the original row intact', () => {
  const current = ['rider'];
  assert.deepEqual(toggleClubRole(current,'volunteer'),['rider','volunteer']);
  assert.deepEqual(toggleClubRole(current,'rider'),['spectator']);
  assert.deepEqual(current,['rider']);
});

test('events are filtered by actual time and ordered with undated sessions last', () => {
  const now = Date.parse('2027-01-01T12:00:00Z');
  const events = [
    {id:'oldest',title:'Practice',event_timestamp:'2026-12-30T10:00:00Z'},
    {id:'undefined',title:'Training to confirm',event_timestamp:null},
    {id:'past',title:'League',competition:'Winter Cup',event_timestamp:'2027-01-01T11:59:59Z'},
    {id:'start',title:'Training',venue:'Alder Vale',event_timestamp:'2027-01-01T12:00:00Z'},
    {id:'next',title:'Training',event_timestamp:'2027-01-02T08:00:00+10:30'},
  ];
  assert.deepEqual(filterClubEvents(events,'upcoming','',now).map(event=>event.id),['start','next']);
  assert.deepEqual(filterClubEvents(events,'past','',now).map(event=>event.id),['past','oldest']);
  assert.deepEqual(filterClubEvents(events,'all','ALDER',now).map(event=>event.id),['start']);
  assert.deepEqual(filterClubEvents(events,'past','winter',now).map(event=>event.id),['past']);
  assert.equal(filterClubEvents(events,'all','',now).at(-1).id,'undefined');
});

test('database conflicts prompt refresh without disclosing backend details', () => {
  assert.match(membershipError({code:'40001'}),/Someone changed/);
  assert.doesNotMatch(membershipError({code:'42501',message:'private record id'}),/private record id/);
});
