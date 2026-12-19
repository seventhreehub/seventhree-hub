import assert from 'node:assert/strict';
import test from 'node:test';
import {authorDirectory, contrastRatio, createLatestReads, dockColumns, marketplacePageSize, mobileContrast, refreshReads, startupReads} from '../src/mobileQuality.mjs';

test('startup defers secondary lists while keeping the competition catalogue',()=>{
  assert.deepEqual(startupReads,['directory','events','catalog','news']);
  assert.ok(!startupReads.includes('marketplace')&&!startupReads.includes('standings'));
});

test('refresh plans keep permission reads and limit data to the active section',()=>{
  assert.deepEqual(refreshReads('standings',true),['identity','standings','automaticStandings']);
  assert.deepEqual(refreshReads('news',false),['news']);
  assert.ok(!refreshReads('marketplace',false).includes('marketplace'));
  assert.ok(refreshReads('marketplace',true).includes('openListing'));
  assert.ok(refreshReads('hub',true).includes('openMatch'));
  assert.ok(refreshReads('forums',true).includes('identity'));
});

test('older reads cannot override a newer refresh or a switched account',async()=>{
  let revision=1;
  const begin=createLatestReads(()=>revision);
  const oldMarket=begin('marketplace');
  const currentNews=begin('news');
  let finish;
  const response=new Promise(resolve=>{finish=resolve;});
  const state=[];
  const older=response.then(result=>{if(oldMarket())state.push(result);});
  const newMarket=begin('marketplace');
  if(newMarket())state.push('current');
  assert.ok(currentNews());
  finish('stale');
  await older;
  assert.deepEqual(state,['current']);
  revision++;
  assert.equal(newMarket(),false);
  assert.equal(currentNews(),false);
});

test('author indexing preserves first visible name, role order and protected-role treatment',()=>{
  const directory=authorDirectory([{id:'one',full_name:'Rider',base_roles:['admin','spectator']}],[
    {user_id:'one',status:'pending',roles:['manager']},
    {user_id:'one',status:'approved',roles:['spectator','rider']},
    {user_id:'two',status:'approved',roles:['admin']},
  ]);
  assert.deepEqual(directory.get('one'),{name:'Rider',roles:['spectator','rider']});
  assert.deepEqual(directory.get('two'),{name:'Member',roles:['spectator']});
});

test('the dock wraps for large type or a narrow viewport while presentation limits stay bounded',()=>{
  assert.equal(dockColumns(390,1),5);
  assert.equal(dockColumns(390,1.6),3);
  assert.equal(dockColumns(290,1),3);
  assert.equal(marketplacePageSize,16);
});

test('updated form outlines and danger text have readable contrast',()=>{
  assert.ok(contrastRatio(mobileContrast.dark.controlBorder,'#0B0B0E')>=3);
  assert.ok(contrastRatio(mobileContrast.light.controlBorder,'#F3F3F5')>=3);
  assert.ok(contrastRatio(mobileContrast.dark.dangerText,'#25252B')>=4.5);
  assert.ok(contrastRatio(mobileContrast.light.dangerText,'#EBEBEF')>=4.5);
});

test('Club Hub refresh includes the signed-in queue and invalidates pending reads on account switch', () => {
  const keys = refreshReads('my_clubs', true);
  assert.deepEqual(keys, ['identity', 'directory', 'events', 'followedClubs', 'membership']);
  assert.ok(!refreshReads('my_clubs', false).includes('membership'));
  let revision = 1;
  const begin = createLatestReads(() => revision);
  const pending = keys.map(begin);
  revision++;
  const nextDirectory = begin('directory');
  assert.ok(pending.every(current => !current()));
  assert.ok(nextDirectory());
});
