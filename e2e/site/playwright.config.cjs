const { defineConfig, devices } = require('@playwright/test');

const origin = 'http://127.0.0.1:4173';

module.exports = defineConfig({
  testDir: '.',
  testMatch: '*.spec.cjs',
  use: {
    ...devices['Pixel 7'],
    baseURL: origin + '/seventhree-hub/',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE },
  },
  webServer: {
    command: 'node serve.cjs',
    url: origin + '/seventhree-hub/privacy.html',
    reuseExistingServer: false,
  },
});
