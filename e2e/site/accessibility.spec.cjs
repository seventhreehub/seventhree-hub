const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

for (const colorScheme of /** @type {const} */ (['light', 'dark'])) {
  for (const pageName of ['privacy.html', 'terms.html', 'delete-account.html']) {
    test(`${pageName} passes automated accessibility checks in ${colorScheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(pageName);
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(violations.map(({ id, nodes }) => ({
        rule: id,
        elements: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
      }))).toEqual([]);
    });
  }
}
