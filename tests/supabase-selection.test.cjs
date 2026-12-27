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
  EXPO_PUBLIC_PHASE3_SUPABASE_URL: 'https://djinsuxoqmbuxorfiqzd.supabase.co',
  EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY: 'sb_publishable_phase3_fixture',
};

function setupClient(env) {
  const modules = {
    'react-native-url-polyfill/auto': {},
    './src/safety/mobileAuth': {mobileAuth: () => ({})},
    './src/safety/photoRead.mjs': {},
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

test('the owner testing branch refuses the regular app configuration', () => {
  assert.throws(() => setupClient(usual), /Launch this owner testing branch/);
});

test('a Phase 3 build selects the isolated URL and key even when regular settings are present', () => {
  const client = setupClient({ ...usual, ...phase3 });
  assert.equal(client.url, phase3.EXPO_PUBLIC_PHASE3_SUPABASE_URL);
  assert.equal(client.key, phase3.EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY);
});

test('missing Phase 3 settings fail closed without falling back to regular settings', () => {
  for (const name of ['EXPO_PUBLIC_PHASE3_SUPABASE_URL', 'EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY']) {
    assert.throws(() => setupClient({ ...usual, ...phase3, [name]: '' }), /Launch this owner testing branch/);
  }
});

test('the owner testing branch refuses a mismatched project or an admin key', () => {
  for (const override of [
    { EXPO_PUBLIC_PHASE3_SUPABASE_URL: 'https://iluasrnckksqpabfhgyg.supabase.co' },
    { EXPO_PUBLIC_PHASE3_SUPABASE_URL: phase3.EXPO_PUBLIC_PHASE3_SUPABASE_URL + '/rest/v1' },
    { EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY: 'sb_secret_wrong_fixture' },
  ]) assert.throws(() => setupClient({ ...phase3, ...override }), /accepts only the isolated Phase 3 project/);
});
