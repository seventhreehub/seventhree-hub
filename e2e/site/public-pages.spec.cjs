const { test, expect } = require('@playwright/test');

test('the public landing page redirects to the privacy notice', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveURL(/\/seventhree-hub\/privacy\.html$/);
  await expect(page.getByRole('heading', { name: 'Privacy Notice', exact: true })).toBeVisible();
});

test('privacy and terms link to each other at the GitHub Pages path', async ({ page }) => {
  await page.goto('privacy.html');
  await page.getByRole('link', { name: 'Terms of Use' }).click();
  await expect(page).toHaveURL(/\/seventhree-hub\/terms\.html$/);
  await expect(page.getByRole('heading', { name: 'Terms of Use', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Privacy Notice' }).click();
  await expect(page.getByRole('heading', { name: 'Privacy Notice', exact: true })).toBeVisible();
});

test('account deletion can be requested outside the app', async ({ page }) => {
  await page.goto('privacy.html');
  await page.getByRole('link', { name: /request account deletion/i }).click();
  await expect(page).toHaveURL(/\/seventhree-hub\/delete-account\.html$/);
  await expect(page.getByRole('heading', { name: 'Request deletion without the app' })).toBeVisible();
  await expect(page.getByRole('link', { name: /email seventhree hub/i })).toHaveAttribute(
    'href', /^mailto:seventhreehub@gmail\.com\?subject=/
  );
});

test('legal pages fit a phone and load no third-party requests', async ({ page, baseURL }) => {
  if (!baseURL) throw new Error('The test server URL is required');
  const origin = new URL(baseURL).origin;
  /** @type {string[]} */
  const outside = [];
  await page.route('**/*', route => {
    const url = route.request().url();
    if (new URL(url).origin === origin) return route.continue();
    outside.push(url);
    return route.abort();
  });

  for (const file of ['privacy.html', 'terms.html', 'delete-account.html']) {
    const response = await page.goto(file);
    expect(response?.ok()).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      page.viewportSize()?.width ?? 0
    );
  }

  expect(outside).toEqual([]);
});
