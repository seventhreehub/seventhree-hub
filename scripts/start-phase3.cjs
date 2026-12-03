const { spawnSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { dirname, resolve } = require('node:path');
const { build } = require('../eas.json');

const root = dirname(require.resolve('../package.json'));
const profile = build['phase3-test'].env;
let config;

try {
  config = JSON.parse(readFileSync(resolve(root, 'phase3-test-settings.local.json'), 'utf8'));
} catch {
  console.error('The Phase 3 test settings are missing or unreadable. Extract the full test kit into a folder and try again.');
  process.exit(1);
}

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
if (checked.status !== 0) process.exit(1);

let expoCli;
try {
  expoCli = require.resolve('expo/bin/cli');
} catch {
  console.error('The app packages are missing. On Windows, use Start-Phase3-Test.cmd to install them and start Expo Go.');
  process.exit(1);
}

const result = spawnSync(process.execPath, [expoCli, 'start', '--go', '--lan', ...process.argv.slice(2)], {
  cwd: root,
  env,
  stdio: 'inherit',
});
process.exitCode = result.status ?? 1;
