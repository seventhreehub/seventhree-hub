const assert = require('node:assert/strict');
const { runInNewContext } = require('node:vm');
const test = require('node:test');
const { transformFileSync } = require('@babel/core');

const { code } = transformFileSync(require.resolve('../supabase.js'), {
  babelrc: false,
  configFile: false,
  plugins: [require.resolve('@babel/plugin-transform-modules-commonjs')],
});
const usual = {
  EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
  EXPO_PUBLIC_SUPABASE_ANON_KEY: 'sb_publishable_usual_fixture',
};
const phase3 = {
  EXPO_PUBLIC_PHASE3_TEST: '1',
  EXPO_PUBLIC_PHASE3_SUPABASE_URL: 'https://phase3-example.supabase.co',
  EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY: 'sb_publishable_phase3_fixture',
};

function setupClient(env) {
  const modules = {
    'react-native-url-polyfill/auto': {},
    '@react-native-async-storage/async-storage': {},
    '@supabase/supabase-js': { createClient: (url, key) => ({ url, key }) },
  };
  const exports = {};
  runInNewContext(code, {
    URL,
    exports,
    require: id => modules[id],
    process: { env },
  });
  return exports.supabase;
}

test('the regular app uses its own Supabase settings and normalises a REST URL', () => {
  const client = setupClient({ ...usual, EXPO_PUBLIC_SUPABASE_URL: usual.EXPO_PUBLIC_SUPABASE_URL + '/rest/v1/' });
  assert.equal(client.url, usual.EXPO_PUBLIC_SUPABASE_URL);
  assert.equal(client.key, usual.EXPO_PUBLIC_SUPABASE_ANON_KEY);
});

test('a Phase 3 build selects the isolated URL and key even when regular settings are present', () => {
  const client = setupClient({ ...usual, ...phase3 });
  assert.equal(client.url, phase3.EXPO_PUBLIC_PHASE3_SUPABASE_URL);
  assert.equal(client.key, phase3.EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY);
});

test('missing Phase 3 settings fail closed without falling back to regular settings', () => {
  for (const name of ['EXPO_PUBLIC_PHASE3_SUPABASE_URL', 'EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY']) {
    assert.throws(() => setupClient({ ...usual, ...phase3, [name]: '' }), /Missing the isolated Supabase configuration/);
  }
});
