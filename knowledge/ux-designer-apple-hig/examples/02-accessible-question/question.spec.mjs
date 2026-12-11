// Run: npx playwright test --trace off (needs @playwright/test and @axe-core/playwright)
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('./question.html', import.meta.url), 'utf8');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.beforeEach(async ({ page }) => {
  await page.route('https://fanm.test/**', (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await page.goto('https://fanm.test/scorecard/8');
});

test('no axe violations: initial and error states', async ({ page }) => {
  expect((await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations).toEqual([]);
  await page.getByRole('button', { name: 'See my results' }).click();
  await expect(page.getByText('Choose an answer to continue.')).toBeVisible();
  expect((await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations).toEqual([]);
});

test('empty submit: error is announced, linked and focus moves to the group', async ({ page }) => {
  await page.getByRole('button', { name: 'See my results' }).click();
  const group = page.getByRole('group', { name: 'Do you know your personal credit score?' });
  await expect(group).toHaveAttribute('aria-invalid', 'true');
  await expect(group).toHaveAccessibleDescription(/Choose an answer to continue/);
  await expect(page.getByRole('radio', { name: "I don't know" })).toBeFocused();
});

test('keyboard only: arrows choose, Enter submits', async ({ page }) => {
  await page.getByRole('radio', { name: "I don't know" }).focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'Prefer not to say' })).toBeChecked();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Your results are ready.');
});

test('every control is at least 44x44 CSS px', async ({ page }) => {
  for (const loc of [page.locator('label.opt'), page.getByRole('button'), page.getByRole('link')]) {
    for (const el of await loc.all()) {
      const b = await el.boundingBox();
      expect(b.height, await el.textContent()).toBeGreaterThanOrEqual(44);
      expect(b.width).toBeGreaterThanOrEqual(44);
    }
  }
});
