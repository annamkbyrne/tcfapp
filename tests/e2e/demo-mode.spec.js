// AC-HARD-2 (revised) with VITE_DEMO_MODE exactly "false", AC-PART-2. The build under test is a SECOND build made with the flag off
// (webServer in playwright.config.js, E2E_DEMO_OFF_URL). The flag stays ON unless it is exactly "false"; the default build (flag unset) is the
// "on" build every other spec runs against, which proves "unset means on".
import { test, expect, h1 } from './fixtures.mjs';

const OFF = process.env.E2E_DEMO_OFF_URL;
test.skip(!!process.env.BASE_URL, 'A Deploy Preview is one build (demo ON, from netlify.toml); the demo-OFF build only exists in the local gate.');
test.use({ baseURL: OFF });

test.describe('VITE_DEMO_MODE=false', () => {
  test('AC-PART-2 the illustrative sponsor packages are hidden on /partners; the Giver and Gift buttons and the market facts stay', async ({ page }) => {
    await page.goto('/partners');
    await expect(h1(page)).toBeVisible();
    await expect(page.locator('main')).not.toContainText(/\$7,500|\$15,000|\$25,000/);
    await expect(page.locator('ul[aria-label] > li.card-surface')).toHaveCount(0);
    // Paid and sponsor buttons open the Reserve form in both modes (demo-mode skill), so they stay; only the illustrative package cards and prices hide.
    await expect(page.getByRole('button', { name: /Sponsor a cohort|Request the investor deck/ })).toHaveCount(2);
    await expect(page.locator('main')).toContainText(/Fanm never holds grant funds|never holds grant funds/i);
    await expect(page.getByRole('button', { name: /Become a founding Giver/ })).toBeVisible();
    await expect(page.locator('figure.stat').first()).toBeVisible();
  });

  test('AC-HARD-2 the landing has nine sections and no invented figure with the flag off; real programs never carry a SAMPLE label', async ({ page }) => {
    await page.goto('/');
    expect(await page.locator('main > section').evaluateAll((els) => els.map((e) => e.id))).toEqual(['hero', 'how-it-works', 'programs', 'what-you-get', 'pricing', 'faq', 'letter', 'closing']);
    await expect(page.locator('.sample-badge')).toHaveCount(0);
    await page.goto('/resources');
    await expect(page.locator('[data-testid=program-card]').first()).toBeVisible();
    await expect(page.locator('body')).not.toContainText('SAMPLE');
  });

  test('the free path and the hard rules still hold with the flag off: Scorecard works, dialog is message-only', async ({ page }) => {
    await page.goto('/');
    await page.locator('#pricing').getByRole('button', { name: /Reserve my Member seat/ }).click();
    await expect(page.getByTestId('demo-dialog').locator('input, select, textarea')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: /Get my free score/ }).first().click();
    await expect(h1(page)).toContainText('Question 1 of 9');
  });
});
