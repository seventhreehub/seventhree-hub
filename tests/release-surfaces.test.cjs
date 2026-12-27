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
test('marketplace never mounts seller URL arrays and page size matches bounded cover RPC', async () => {
  const app = read('App.js');
  assert(!app.includes('.image_urls'));
  assert(app.includes('access.photos && clubId'));
  const { marketplacePageSize } = await import('../src/mobileQuality.mjs');
  assert.equal(marketplacePageSize, 16);
  const sql = read('supabase/migrations/20261224180000_mobile_surface_gates.sql');
  assert(sql.includes('and app_private.media_readable(m,false)'));
  assert(sql.includes('before insert or update of image_urls'));
});
test('review APK fails closed and uses a distinct app id and scheme', () => {
  const review = require('../app.config.js');
  const original = process.env;
  try {
    process.env = { SEVENTHREE_REVIEW_APK: '1' };
    assert.throws(() => review({ config: {} }), /isolated/);
    Object.assign(process.env, {
      EXPO_PUBLIC_PHASE3_TEST: '1',
      EXPO_PUBLIC_PHASE3_SUPABASE_URL: 'https://djinsuxoqmbuxorfiqzd.supabase.co',
    });
    const result = review({ config: { android: {} } });
    assert.equal(result.android.package, 'com.seventhreehub.review');
    assert.equal(result.updates.enabled, false);
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://example.invalid';
    assert.throws(() => review({ config: {} }), /isolated/);
  } finally {
    process.env = original;
  }
});
test('reviewed JPEG keeps binary bytes, sends scoped credentials and fails closed', async () => {
  const { readPhoto } = await import('../src/safety/photoRead.mjs');
  const bytes = Uint8Array.from([255, 216, 255, 192, 0, 250, 255, 217]);
  const read = (photo, request, token = 'fixture') =>
    readPhoto('https://example.invalid', 'example', token, photo, new AbortController().signal, request);
  const blob = await read({ asset: 'reference', official: true }, (url, options) => {
    assert.equal(url, 'https://example.invalid/functions/v1/reviewed-media');
    assert.equal(options.headers.get('purpose'), 'official');
    assert.equal(options.headers.get('authorization'), 'Bearer fixture');
    assert.equal(options.cache, 'no-store');
    assert.equal(options.redirect, 'error');
    return new Response(bytes, { headers: { 'Content-Type': 'image/jpeg' } });
  });
  assert.deepEqual(new Uint8Array(await blob.arrayBuffer()), bytes);
  assert.equal(
    await read(
      { asset: 'x' },
      () => {
        throw Error('unauthorised request');
      },
      '',
    ),
    null,
  );
  assert.equal(await read({ caseTicket: 'y' }, () => new Response('denied', { status: 403 })), null);
  assert.equal(await read({ asset: 'z' }, () => new Response('html')), null);
  assert.equal(
    await read(
      { asset: 'z' },
      () => new Response(new Uint8Array(1048577), { headers: { 'Content-Type': 'image/jpeg' } }),
    ),
    null,
  );
});

test('private Android workflow provisions on device and never receives GitHub credentials',()=>{
 const workflow=read('.github/workflows/android-review.yml');
 assert.doesNotMatch(workflow,/secrets\.|review\.enc|qa\/input/);
 assert.match(workflow,/ReviewSetup/);
 const setup=read('scripts/ReviewSetup.js');
 assert.match(setup,/https:\/\/djinsuxoqmbuxorfiqzd\.supabase\.co\/auth\/v1\/settings/);
 assert(!setup.includes('iluasrnckksqpabfhgyg'));
 assert(setup.indexOf('if (ready)')<setup.indexOf("require('../App')"));
 assert(setup.includes('if (!valid(value))'));
});

test('Expo 58 review build retains the compatible native Worklets API pair', () => {
  const deps = require('../package-lock.json').packages;
  assert.equal(deps['node_modules/react-native-reanimated'].peerDependencies['react-native-worklets'], '0.14.x');
  assert.match(deps['node_modules/react-native-worklets'].version, /^0\.14\./);
});

test('direct moderation is limited to the pending queue while case tickets remain separate', async () => {
  const {readPhoto}=await import('../src/safety/photoRead.mjs');
  for (const [photo,purpose] of [[{asset:'a'},null],[{asset:'a',review:true},'queue'],[{caseTicket:'c',review:true},null]]) {
    await readPhoto('https://example.invalid','fixture','fixture',photo,new AbortController().signal,(url,options)=>{
      assert.equal(options.headers.get('purpose'),purpose);
      return new Response('Unavailable',{status:403});
    });
  }
  const sql=read('supabase/migrations/20261224180000_mobile_surface_gates.sql');
  assert.match(sql,/purpose is not distinct from 'queue' and public.can_moderate/);
  assert.match(sql,/not moderator or m.status<>'pending'/);
  assert.match(sql,/revoke all on function public.media_authorise.*from public,anon,authenticated/);
});
