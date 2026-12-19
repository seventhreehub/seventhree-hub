import assert from 'node:assert/strict';
import test from 'node:test';
import { filterMarketplace,groupMatchCards,isUpcomingFixture } from '../src/acceptanceLists.mjs';
import { dateTimeLabel } from '../src/displayDates.mjs';
import { graphicRows } from '../src/exports/report.mjs';

test('marketplace search combines title and description matches with availability',()=>{
  const bike={title:'Cycle Speedway bike',description:'Ready for winter practice',is_sold:false};
  const wheels={title:'Wheelset',description:'Cycle Speedway wheels for practice',is_sold:true};
  assert.deepEqual(filterMarketplace([bike,wheels],'available',' practice SPEEDWAY '),[bike]);
  assert.deepEqual(filterMarketplace([bike,wheels],'sold','speedway'),[wheels]);
  assert.deepEqual(filterMarketplace([bike,wheels],'all',''),[bike,wheels]);
});

test('live fixtures remain upcoming after their scheduled start',()=>{
  const now=Date.parse('2027-02-01T14:00Z');
  const fixture={event_timestamp:'2027-02-01T13:00Z'};
  assert.equal(isUpcomingFixture({...fixture,is_live:true},now),true);
  assert.equal(isUpcomingFixture({...fixture,is_live:false},now),false);
  assert.equal(isUpcomingFixture({event_timestamp:null},now),true);
});

test('championships sort among fixtures in local calendar months and are grouped once',()=>{
  const fixture={id:'x',event_timestamp:'2027-01-31T21:30Z',event_timezone:'Australia/Adelaide'};
  const edition={id:'x',starts_on:'2027-02-05',ends_on:'2027-03-01'};
  const groups=groupMatchCards([fixture],[edition,edition]);
  assert.equal(groups[0].monthLabel,'February 2027');
  assert.deepEqual(groups[0].cards.map(card=>card.fixture||card.championship),[fixture,edition]);
  assert.equal(groupMatchCards([], [edition], true)[0].monthLabel,'March 2027');
  assert.equal(dateTimeLabel(fixture.event_timestamp,fixture.event_timezone,true),'01-02-2027 · 08:00');
});

test('graphics preserve fractional scores and keep logo selection associated with the team',()=>{
  const [row]=graphicRows({columns:['Club','Score'],logos:{'Alder Vale':'logo'}},[['Alder Vale',12.375]]);
  assert.deepEqual(row,{label:'Alder Vale',score:'12.375',logo:'logo'});
});
