const { Buffer } = require('node:buffer');
const { statSync } = require('node:fs');

const PHASE3_PROJECT_REF = 'djinsuxoqmbuxorfiqzd';
const PRODUCTION_PROJECT_REF = 'iluasrnckksqpabfhgyg';
const PRODUCTION_PROJECT_URL = `https://${PRODUCTION_PROJECT_REF}.supabase.co`;

function isPublicKey(key, ref) {
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return true;

  const legacyKey = key.match(/^[\w-]+\.([\w-]+)\.[\w-]+$/);
  if (!legacyKey) return false;

  try {
    const claims = JSON.parse(Buffer.from(legacyKey[1], 'base64url').toString('utf8'));
    return claims?.role === 'anon' && claims.ref === ref;
  } catch {
    return false;
  }
}

const buildProfile = process.env.EAS_BUILD_PROFILE;
const androidSmokeBuild = buildProfile === 'phase3-android-smoke';
const isolatedBuild = process.env.EXPO_PUBLIC_PHASE3_TEST === '1';
const appUrl = (isolatedBuild ? process.env.EXPO_PUBLIC_PHASE3_SUPABASE_URL : process.env.EXPO_PUBLIC_SUPABASE_URL)
  ?.trim().replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
const endpoint = URL.canParse(appUrl) ? new URL(appUrl) : null;
const isLiveBuild = buildProfile && endpoint?.hostname.replace(/\.$/, '') === `${PRODUCTION_PROJECT_REF}.supabase.co`;

if ((buildProfile === 'production' || isLiveBuild) && process.env.SEVENTHREE_PHASE3_LIVE_READY !== '1') {
  console.error('Phase 3 live builds are paused. Complete and verify the live rollout in OWNER_TODO.md before enabling them.');
  process.exitCode = 1;
} else if (buildProfile === 'production') {
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() || '';
  if (isolatedBuild || endpoint?.href !== `${PRODUCTION_PROJECT_URL}/` || !isPublicKey(key, PRODUCTION_PROJECT_REF)) {
    console.error('Production builds must use the live Supabase URL and a publishable or legacy anon key.');
    process.exitCode = 1;
  }
} else if (buildProfile === 'phase3-test' || androidSmokeBuild) {
  const platform = process.env.EAS_BUILD_PLATFORM;
  const ref = process.env.SEVENTHREE_TEST_SUPABASE_REF?.trim() || '';
  const url = process.env.EXPO_PUBLIC_PHASE3_SUPABASE_URL?.trim().replace(/\/$/, '');
  const key = process.env.EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY?.trim() || '';
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON?.trim();
  const hasAndroidConfig = googleServicesFile && statSync(googleServicesFile, { throwIfNoEntry: false })?.isFile();

  if (!isolatedBuild) {
    console.error('Enable the isolated app configuration for this Phase 3 build.');
    process.exitCode = 1;
  } else if (ref !== PHASE3_PROJECT_REF) {
    console.error('Use the SevenThree Hub Phase 3 Test project reference.');
    process.exitCode = 1;
  } else if (url !== `https://${ref}.supabase.co`) {
    console.error('Set EXPO_PUBLIC_PHASE3_SUPABASE_URL to the HTTPS base URL of the isolated project.');
    process.exitCode = 1;
  } else if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
    console.error('Use the isolated project’s publishable key.');
    process.exitCode = 1;
  } else if (androidSmokeBuild && platform !== 'android') {
    console.error('The Phase 3 smoke build is only for Android.');
    process.exitCode = 1;
  } else if (!androidSmokeBuild && platform === 'android' && !hasAndroidConfig) {
    console.error('Provide GOOGLE_SERVICES_JSON as an EAS file variable for the Android notification test build.');
    process.exitCode = 1;
  } else {
    console.log('Phase 3 build is configured for the isolated Supabase project.');
  }
}
