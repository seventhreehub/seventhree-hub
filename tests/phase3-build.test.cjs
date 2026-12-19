const assert = require('node:assert/strict');
const { Buffer } = require('node:buffer');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const test = require('node:test');
const { build } = require('../eas.json');

const hook = require.resolve('../scripts/check-eas-test-backend.cjs');
const profile = build['phase3-test'];
const stageRef = profile.env.SEVENTHREE_TEST_SUPABASE_REF;
const liveRef = 'iluasrnckksqpabfhgyg';
const env = {
  ...profile.env,
  EAS_BUILD_PROFILE: 'phase3-test',
  EAS_BUILD_PLATFORM: 'ios',
  EXPO_PUBLIC_PHASE3_SUPABASE_URL: `https://${stageRef}.supabase.co`,
  EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY: 'sb_publishable_test_fixture',
};

function preflight(overrides = {}) {
  const result = spawnSync(process.execPath, [hook], {
    env: { ...env, ...overrides },
    encoding: 'utf8',
  });
  assert.ifError(result.error);
  return result;
}

function fixtureJwt(role, ref) {
  const payload = Buffer.from(JSON.stringify({ role, ref })).toString('base64url');
  return `fixture.${payload}.signature`;
}

test('Phase 3 internal builds accept only the configured test backend', () => {
  assert.equal(profile.environment, 'preview');
  assert.equal(build[profile.extends].distribution, 'internal');
  assert.equal(preflight().status, 0);
  assert.equal(preflight({ EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY: fixtureJwt('anon', stageRef) }).status, 1);

  for (const [label, overrides] of [
    ['missing isolation switch', { EXPO_PUBLIC_PHASE3_TEST: '' }],
    ['missing test URL', { EXPO_PUBLIC_PHASE3_SUPABASE_URL: '' }],
    ['live URL', { EXPO_PUBLIC_PHASE3_SUPABASE_URL: `https://${liveRef}.supabase.co` }],
    ['different isolated project', {
      SEVENTHREE_TEST_SUPABASE_REF: 'aaaaaaaaaaaaaaaaaaaa',
      EXPO_PUBLIC_PHASE3_SUPABASE_URL: 'https://aaaaaaaaaaaaaaaaaaaa.supabase.co',
    }],
    ['live reference', {
      SEVENTHREE_TEST_SUPABASE_REF: liveRef,
      EXPO_PUBLIC_PHASE3_SUPABASE_URL: `https://${liveRef}.supabase.co`,
    }],
    ['URL includes a REST path', { EXPO_PUBLIC_PHASE3_SUPABASE_URL: env.EXPO_PUBLIC_PHASE3_SUPABASE_URL + '/rest/v1' }],
    ['missing app key', { EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY: '' }],
    ['wrong legacy project', { EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY: fixtureJwt('anon', liveRef) }],
  ]) {
    assert.equal(preflight(overrides).status, 1, label);
  }
});

test('build preflight rejects administrative keys without printing them', () => {
  for (const key of ['sb_secret_test_fixture', fixtureJwt('service_role', stageRef)]) {
    const result = preflight({ EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY: key });
    assert.equal(result.status, 1);
    assert.equal((result.stdout + result.stderr).includes(key), false);
  }
});

test('Android Phase 3 builds require a Firebase app configuration file', t => {
  const directory = mkdtempSync(join(tmpdir(), 'phase3-build-test-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const fixture = join(directory, 'google-services.json');
  assert.equal(preflight({ EAS_BUILD_PLATFORM: 'android', GOOGLE_SERVICES_JSON: directory }).status, 1);
  assert.equal(preflight({ EAS_BUILD_PLATFORM: 'android', GOOGLE_SERVICES_JSON: fixture }).status, 1);
  writeFileSync(fixture, '{}');
  assert.equal(preflight({ EAS_BUILD_PLATFORM: 'android', GOOGLE_SERVICES_JSON: fixture }).status, 0);
});

test('other build profiles can use an unrelated backend', () => {
  const result = spawnSync(process.execPath, [hook], {
    env: { EAS_BUILD_PROFILE: 'preview', EXPO_PUBLIC_SUPABASE_URL: env.EXPO_PUBLIC_PHASE3_SUPABASE_URL },
  });
  assert.equal(result.status, 0);
});

test('production and any other build against live are blocked before the rollout is verified', () => {
  const liveEnv = {
    EXPO_PUBLIC_PHASE3_TEST: '',
    EXPO_PUBLIC_SUPABASE_URL: `https://${liveRef}.supabase.co/rest/v1/`,
    EXPO_PUBLIC_SUPABASE_ANON_KEY: fixtureJwt('anon', liveRef),
  };
  for (const profile of ['production', 'preview', 'development']) {
    const result = preflight({ ...liveEnv, EAS_BUILD_PROFILE: profile });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /live builds are paused/);
  }
  assert.equal(preflight({ EAS_BUILD_PROFILE: 'production' }).status, 1);
  assert.equal(preflight({
    ...liveEnv, EAS_BUILD_PROFILE: 'preview', EXPO_PUBLIC_SUPABASE_URL: `https://${liveRef}.supabase.co:443/`,
  }).status, 1);

  const verified = { ...liveEnv, EAS_BUILD_PROFILE: 'production', SEVENTHREE_PHASE3_LIVE_READY: '1' };
  assert.equal(preflight(verified).status, 0);
  assert.equal(preflight({ ...verified, EXPO_PUBLIC_PHASE3_TEST: '1' }).status, 1);
  const adminKey = fixtureJwt('service_role', liveRef);
  const withAdminKey = preflight({ ...verified, EXPO_PUBLIC_SUPABASE_ANON_KEY: adminKey });
  assert.equal(withAdminKey.status, 1);
  assert.equal((withAdminKey.stdout + withAdminKey.stderr).includes(adminKey), false);
});

test('the internal Android smoke build uses the isolated backend and can build without Firebase', () => {
  const smoke = build['phase3-android-smoke'];
  assert.equal(smoke.extends, 'phase3-test');
  assert.equal(smoke.android.buildType, 'apk');
  const overrides = { EAS_BUILD_PROFILE: 'phase3-android-smoke', EAS_BUILD_PLATFORM: 'android' };
  assert.equal(preflight(overrides).status, 0);
  assert.equal(preflight({ ...overrides, EAS_BUILD_PLATFORM: 'ios' }).status, 1);
  assert.equal(preflight({ ...overrides, EXPO_PUBLIC_PHASE3_SUPABASE_URL: `https://${liveRef}.supabase.co` }).status, 1);
});
