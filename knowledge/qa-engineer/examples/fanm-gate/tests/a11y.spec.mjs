// Example 2 (part 2): every state, both themes.
import { test, expect, fingerprint } from './axe-test.mjs';

for (const theme of ['fanm-light', 'fanm-dark']) {
  test(`home has no WCAG 2.2 AA violations in ${theme}`, async ({ page, makeAxeBuilder }, testInfo) => {
    await page.goto('/');
    await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
    const results = await makeAxeBuilder().analyze();
    await testInfo.attach(`axe-${theme}`, { body: JSON.stringify(results, null, 2), contentType: 'application/json' });
    expect(fingerprint(results)).toEqual([]);
  });
}

test('offline banner state is also clean @pwa', async ({ page, context, makeAxeBuilder }) => {
  await page.goto('/');
  await context.setOffline(true);
  await expect(page.getByRole('status')).toHaveText(/offline/);
  expect(fingerprint(await makeAxeBuilder().analyze())).toEqual([]);
  await context.setOffline(false);
});

test('PRD hard rule: demo shows SAMPLE and no funding promise', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('SAMPLE', { exact: false })).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/guaranteed funding|you will be funded/i);
});
