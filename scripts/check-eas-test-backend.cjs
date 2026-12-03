const { Buffer } = require('node:buffer');
const { statSync } = require('node:fs');

const PRODUCTION_PROJECT_REF = 'iluasrnckksqpabfhgyg';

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
if (buildProfile === 'phase3-test' || androidSmokeBuild) {
  const platform = process.env.EAS_BUILD_PLATFORM;
  const ref = process.env.SEVENTHREE_TEST_SUPABASE_REF?.trim() || '';
  const url = process.env.EXPO_PUBLIC_PHASE3_SUPABASE_URL?.trim().replace(/\/$/, '');
  const key = process.env.EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY?.trim() || '';
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON?.trim();
  const hasAndroidConfig = googleServicesFile && statSync(googleServicesFile, { throwIfNoEntry: false })?.isFile();

  if (process.env.EXPO_PUBLIC_PHASE3_TEST !== '1') {
    console.error('Enable the isolated app configuration for this Phase 3 build.');
    process.exitCode = 1;
  } else if (!/^[a-z0-9]{20}$/.test(ref) || ref === PRODUCTION_PROJECT_REF) {
    console.error('Set SEVENTHREE_TEST_SUPABASE_REF to the isolated Supabase project reference.');
    process.exitCode = 1;
  } else if (url !== `https://${ref}.supabase.co`) {
    console.error('Set EXPO_PUBLIC_PHASE3_SUPABASE_URL to the HTTPS base URL of the isolated project.');
    process.exitCode = 1;
  } else if (!isPublicKey(key, ref)) {
    console.error('Use the isolated project’s publishable or legacy anon key.');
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
