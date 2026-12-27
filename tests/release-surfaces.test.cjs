const test = require('node:test');
const assert = require('node:assert/strict');
const read = (p) => require('node:fs').readFileSync(p, 'utf8');
test('closed surfaces cover raw, contact, reaction and mediated reads', () => {
  const sql = read('supabase/migrations/20261224180000_mobile_surface_gates.sql');
  for (const table of [
    'discussion_channels',
    'discussion_threads',
    'discussion_posts',
    'thread_reactions',
    'marketplace_listings',
    'marketplace_comments',
    'listing_contacts',
  ])
    assert(sql.includes("'" + table + "'"));
  assert.match(sql, /as restrictive for all to anon,authenticated[\s\S]+with check/);
  assert.match(sql, /check \(juniors is false\)/);
  for (const kind of ['listing', 'thread', 'reply'])
    assert(sql.includes("when '" + kind + "' then app_private.surface_enabled"));
  const app = read('App.js');
  for (const key of ['community', 'marketplace']) assert(app.includes('adult&&access.' + key + '===true'));
  assert(!read('src/safety/Access.js').includes('options.juniors'));
});
test('simulation verifies seller and comment with caller access', () => {
  const push = read('supabase/functions/send-push/index.ts').split("kind === 'listing_comment'")[1];
  assert.match(push, /access.marketplace !== true/);
  assert.equal(push.match(/userClient\s+\.from\('marketplace_/g).length, 2);
  assert.match(push, /simulated: true/);
});
test('legacy auth is invalidated, failed encryption has no plaintext fallback and logout is ordered', async () => {
  const { sessionStore } = await import('../src/safety/sessionStore.mjs');
  const disk = new Map([['a', 'legacy']]);
  const store = sessionStore(
    {
      getItem: (k) => disk.get(k) ?? null,
      setItem: (k, v) => disk.set(k, v),
      removeItem: (k) => disk.delete(k),
    },
    {
      seal: (k) => {
        if (k === 'bad') throw Error('locked');
        return 'ciphertext';
      },
      open: (k, v) => (v === 'ciphertext' ? 'token' : null),
    },
  );
  assert.equal(await store.getItem('a'), null);
  assert.equal(disk.size, 0);
  await assert.rejects(store.setItem('bad', 'secret'), /locked/);
  assert.equal(disk.size, 0);
  const write = store.setItem('a', 'token');
  assert.equal(await store.getItem('a'), 'token');
  await write;
  assert(!disk.get('a').includes('token'));
  await Promise.all([store.setItem('a', 'new'), store.removeItem('a')]);
  assert.equal(await store.getItem('a'), null);
});
test('cutover review overlays cannot replace push and separate account and draft keys', () => {
  const files = require('../scripts/cutover-review.cjs')();
  assert(!Object.keys(files).some((k) => k.includes('send-push')));
  assert(!JSON.stringify(files).includes('send-push-acceptance'));
  assert.match(files['supabase.js'], /approved-live/);
  assert.match(files['supabase.js'], /sth-live-v1/);
  assert.match(files['src\/scoring\/scoreVault.js'], /sth-live-score/);
  for (const path of ['App.js', 'src/safety/Access.js'])
    assert.match(files[path], /invoke\('delete-account'/);
});
test('marketplace never mounts seller URL arrays and page size matches bounded cover RPC',async()=>{
 const app=read('App.js');
 assert(!app.includes('.image_urls'));
 assert(app.includes('access.photos && clubId'));
 const {marketplacePageSize}=await import('../src/mobileQuality.mjs');
 assert.equal(marketplacePageSize,16);
 const sql=read('supabase/migrations/20261224180000_mobile_surface_gates.sql');
 assert(sql.includes('and app_private.media_readable(m,false)'));
 assert(sql.includes('before insert or update of image_urls'));
});
test('review APK fails closed and uses a distinct app id and scheme',()=>{
 const review=require('../app.config.js');
 const original=process.env;
 try{
  process.env={SEVENTHREE_REVIEW_APK:'1'};
  assert.throws(()=>review({config:{}}),/isolated/);
  Object.assign(process.env,{EXPO_PUBLIC_PHASE3_TEST:'1',EXPO_PUBLIC_PHASE3_SUPABASE_URL:'https://djinsuxoqmbuxorfiqzd.supabase.co'});
  const result=review({config:{android:{}}});
  assert.equal(result.android.package,'com.seventhreehub.review');
  assert.equal(result.updates.enabled,false);
  process.env.EXPO_PUBLIC_SUPABASE_URL='https://example.invalid';
  assert.throws(()=>review({config:{}}),/isolated/);
 }finally{process.env=original;}
});
