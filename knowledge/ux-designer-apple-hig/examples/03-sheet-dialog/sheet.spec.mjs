// Run: npx playwright test --trace off (needs @playwright/test and @axe-core/playwright)
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('./sheet.html', import.meta.url), 'utf8');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.beforeEach(async ({ page }) => {
  await page.route('https://fanm.test/**', (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await page.goto('https://fanm.test/funding/sample-1');
});

test('open sheet: modal, labelled, no axe violations', async ({ page }) => {
  await page.getByRole('button', { name: 'Save' }).click();
  const dialog = page.getByRole('dialog', { name: 'Save to a list' });
  await expect(dialog).toBeVisible();
  expect((await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations).toEqual([]);
});

test('Escape dismisses (no drag needed) and focus returns to the opener', async ({ page }) => {
  const opener = page.getByRole('button', { name: 'Save' });
  await opener.click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(opener).toBeFocused();
  await expect(page.getByRole('status')).toHaveText('');
});

test('Cancel is leading, Done trailing; Done saves', async ({ page }) => {
  await page.getByRole('button', { name: 'Save' }).click();
  const c = await page.getByRole('button', { name: 'Cancel' }).boundingBox();
  const d = await page.getByRole('button', { name: 'Done' }).boundingBox();
  expect(c.x).toBeLessThan(d.x);
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('status')).toHaveText('Saved to Apply this month.');
});
