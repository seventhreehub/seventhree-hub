const { spawnSync } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');
const { dirname, resolve } = require('node:path');
const { createInterface } = require('node:readline/promises');
const { build } = require('../eas.json');

const root = dirname(require.resolve('../package.json'));
const profile = build['phase3-test'].env;
const ref = profile.SEVENTHREE_TEST_SUPABASE_REF;
const settingsPath = resolve(root, 'phase3-test-settings.local.json');

function readSettings() {
  try {
    return JSON.parse(readFileSync(settingsPath, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return undefined;
    throw new Error('The saved Phase 3 test settings are unreadable.');
  }
}

async function askForSettings() {
  if (!process.stdin.isTTY) throw new Error('Run Start-Phase3-Test.cmd in a Windows command window to set up testing.');
  console.log('Open the API Keys page for SevenThree Hub Phase 3 Test:');
  console.log(`https://supabase.com/dashboard/project/${ref}/settings/api-keys`);
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const key = (await prompt.question('Paste the Publishable key (starts with sb_publishable_) and press Enter: ')).trim();
    if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
      throw new Error('Copy the Publishable key from SevenThree Hub Phase 3 Test, then run the launcher again.');
    }
    return { url: `https://${ref}.supabase.co`, key };
  } finally {
    prompt.close();
  }
}

async function saveSettings(config) {
  const response = await fetch(config.url + '/rest/v1/club_leaders_public?select=club_id&limit=1', {
    method: 'HEAD',
    headers: { apikey: config.key },
    signal: AbortSignal.timeout(10000),
    redirect: 'error',
  }).catch(() => null);
  if (!response) throw new Error('The test project could not be reached. Check your internet connection and try again.');
  if (!response.ok) throw new Error('The test project rejected the key. Copy its Publishable key and run the launcher again.');
  writeFileSync(settingsPath, JSON.stringify(config, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
  console.log('Test settings saved on this PC.');
}

async function main() {
  const existing = readSettings();
  const config = existing === undefined ? await askForSettings() : existing;
  const env = {
    ...process.env,
    ...profile,
    EXPO_NO_DOTENV: '1',
    EXPO_NO_TYPESCRIPT_SETUP: '1',
    EXPO_PUBLIC_PHASE3_SUPABASE_URL: typeof config?.url === 'string' ? config.url : '',
    EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY: typeof config?.key === 'string' ? config.key : '',
  };
  delete env.EXPO_TOKEN;

  const checked = spawnSync(process.execPath, [require.resolve('./check-eas-test-backend.cjs')], {
    cwd: root,
    env: { ...env, EAS_BUILD_PROFILE: 'phase3-test', EAS_BUILD_PLATFORM: '' },
    stdio: 'inherit',
  });
  if (checked.status !== 0) return 1;

  if (existing === undefined) await saveSettings(config);

  let expoCli;
  try {
    expoCli = require.resolve('expo/bin/cli');
  } catch {
    throw new Error('The app packages are missing. Run Start-Phase3-Test.cmd to install them and start Expo Go.');
  }

  const result = spawnSync(process.execPath, [expoCli, 'start', '--go', '--lan', ...process.argv.slice(2)], {
    cwd: root,
    env,
    stdio: 'inherit',
  });
  return result.status ?? 1;
}

main().then(exitCode => {
  process.exitCode = exitCode;
}).catch(error => {
  console.error(error instanceof Error ? error.message : 'The Phase 3 test could not start.');
  process.exitCode = 1;
});
