// AC-HARD-2 second half / demo-mode skill: "tests cover both modes". The build under test here is a SECOND build made with
// VITE_DEMO_MODE=false (see webServer in playwright.config.js, served on E2E_DEMO_OFF_URL). Ruling: the flag stays ON unless it is exactly "false".
// The default build (flag unset) is the "on" build every other spec runs against, which proves "unset means on".
import { test, expect } from './fixtures.mjs';

const OFF = process.env.E2E_DEMO_OFF_URL;
test.skip(!!process.env.BASE_URL, 'A Deploy Preview is one build (demo ON, from netlify.toml); the demo-OFF build only exists in the local gate.');
test.use({ baseURL: OFF });

test.describe('VITE_DEMO_MODE=false', () => {
  test('sections built on invented content do not render: Giver (11), stories (12), partner logos (13), the "27" and the clinic date', async ({ page }) => {
    await page.goto('/');
    const ids = await page.locator('main > section').evaluateAll((els) => els.map((e) => e.id));
    expect(ids).toEqual(['hero', 'at-a-glance', 'ticker', 'sound-familiar', 'how-it-works', 'scorecard-band', 'which-one', 'what-you-get', 'path',
      'pricing', 'calculator', 'letter', 'faq', 'partners-investors', 'closing']);
    const text = await page.locator('body').innerText();
    expect(text).not.toMatch(/Simone Laurent|Keisha|Marisol|Dominique|Ayana|Meridian & Vale|Hibiscus Community Bank|Kessler Ward|Coralline|\$212K/);
    expect(text).not.toMatch(/\b27\b[\s\S]{0,40}opportunit/i);
    expect(text).not.toMatch(/Jan 8/i);
    await expect(page.getByRole('button', { name: /Save my seat/ })).toHaveCount(0);
    await expect(page.locator('.sample-badge')).toHaveCount(0);
  });

  test('with the flag off the Monday Matches card (invented listings) still says it is an illustration', async ({ page }) => {
    await page.goto('/');
    await page.locator('#sound-familiar').getByRole('button').first().click();
    await expect(page.locator('#monday-card')).toContainText(/illustration|illustrative|sample|not real/i);
  });

  test('with the flag off the sponsor price table still says its figures are illustrative (AC-LAND-18)', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#partners-investors caption')).toContainText(/illustrative/i);
  });

  test('the free path and the hard rules still hold with the flag off: Scorecard works, no promise, dialog is message-only', async ({ page }) => {
    await page.goto('/');
    await page.locator('#pricing').getByRole('button', { name: /Reserve my Member seat/ }).click();
    await expect(page.getByTestId('demo-dialog').locator('input, select, textarea')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: /Get my free score/ }).first().click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Are you funding-ready?');
  });
});
