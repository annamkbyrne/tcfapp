// AC-PAY-1..6 and Ruling 1: paid and not-built buttons open ONE shared demo dialog: no inputs, zero network requests.
import { test, expect } from './fixtures.mjs';

// Every opener on the landing page, by section and visible name. (Names come from src/lib/copy/landing.js.)
const OPENERS = [
  ['#at-a-glance', /Save my seat/],
  ['#which-one', /Become a founding Giver/],
  ['#giver', /Become a founding Giver/],
  ['#pricing', /Reserve my founding spot/],
  ['#pricing', /^Join free$/],
  ['#pricing', /Reserve my Member seat/],
  ['#pricing', /Reserve my Circle spot/],
  ['#pricing', /Gift a seat/],
  ['#letter', /Become a founding Giver/],
  ['#partners-investors', /Sponsor a cohort/],
  ['#partners-investors', /Request the investor deck/],
  ['#closing', /Become a founding Giver/],
];

async function dialogChecks(page, watch, opener) {
  const dlg = page.getByTestId('demo-dialog');
  await opener.scrollIntoViewIfNeeded();
  await opener.focus();
  await page.waitForLoadState('networkidle'); // lazy font files load as sections scroll in; settle before counting
  const before = watch.requests.length;
  await page.keyboard.press('Enter');
  await expect(dlg).toBeVisible();
  // names itself, message-only, no inputs of any kind
  await expect(dlg).toHaveAccessibleName(/\w+/);
  await expect(dlg.locator('input, select, textarea, form, iframe')).toHaveCount(0);
  await expect(dlg).toContainText(/Nothing is charged or stored|reservations open soon|doesn.t send anything|don.t save emails|no email is actually sent/i);
  // zero network requests on open
  expect(watch.requests.slice(before), 'requests while opening the dialog').toEqual([]);
  // focus moves inside, to Close
  await expect(dlg.getByRole('button', { name: 'Close' })).toBeFocused();
  // focus trapped: the page behind never takes focus
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    const stray = await page.evaluate(() => { const a = document.activeElement; return a && a !== document.body && !a.closest('dialog[open]') ? (a.textContent || a.tagName).trim().slice(0, 30) : null; });
    expect(stray, 'focus escaped the dialog').toBeNull();
  }
  // Escape closes, focus returns to the opener, still no requests
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  await expect(opener).toBeFocused();
  expect(watch.requests.slice(before), 'requests after closing the dialog').toEqual([]);
}

test.describe('shared demo dialog', () => {
  for (const [section, name] of OPENERS) {
    test(`AC-PAY-1/2/3 ${section} "${name}" opens the message-only dialog, traps focus, Escape returns focus, 0 requests`, async ({ page, watch }) => {
      await page.goto('/');
      await dialogChecks(page, watch, page.locator(section).getByRole('button', { name }).first());
    });
  }

  test('AC-PAY-3 the Close button and a tap on the scrim both close it; focus returns to the opener', async ({ page, watch }) => {
    await page.goto('/');
    const opener = page.locator('#pricing').getByRole('button', { name: /Reserve my Member seat/ });
    await opener.click();
    const dlg = page.getByTestId('demo-dialog');
    await dlg.getByRole('button', { name: 'Close' }).click();
    await expect(dlg).toBeHidden();
    await expect(opener).toBeFocused();
    await opener.click();
    await page.mouse.click(2, 2); // on the backdrop
    await expect(dlg).toBeHidden();
  });

  test('AC-PAY-2 the dialog says nothing is charged; no payment origin, no card field, no storage writes', async ({ page, watch }) => {
    await page.goto('/');
    await page.locator('#pricing').getByRole('button', { name: /Reserve my Member seat/ }).click();
    const dlg = page.getByTestId('demo-dialog');
    await expect(dlg).toContainText('Nothing is charged or stored');
    expect(watch.requests.filter((r) => !r.url.startsWith(watch.origin))).toEqual([]);
    const storage = await page.evaluate(async () => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, await indexedDB.databases?.()]));
    expect(storage).toBe('[{},{},[]]');
  });

  test('AC-PAY-6 nothing on the landing page calls any Function while the dialog flow is used', async ({ page, watch }) => {
    await page.goto('/');
    for (const [section, name] of OPENERS.slice(0, 5)) {
      const o = page.locator(section).getByRole('button', { name }).first();
      await o.scrollIntoViewIfNeeded();
      await o.click();
      await page.keyboard.press('Escape');
    }
    await page.waitForLoadState('networkidle');
    expect(watch.requests.filter((r) => /\/api\/|\/\.netlify\//.test(r.url))).toEqual([]);
  });

  test('footer links that are not built open the same dialog (never a dead link)', async ({ page, watch }) => {
    await page.goto('/');
    const links = page.locator('footer a[href="#footer"]');
    const n = await links.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      await links.nth(i).scrollIntoViewIfNeeded();
      await page.waitForLoadState('networkidle');
      const before = watch.requests.length;
      await links.nth(i).click();
      await expect(page.getByTestId('demo-dialog'), `footer link ${i}`).toBeVisible();
      expect(watch.requests.slice(before)).toEqual([]);
      await page.keyboard.press('Escape');
    }
  });

  test('the dialog offers the free path: "Get my free score" goes to /scorecard', async ({ page }) => {
    await page.goto('/');
    await page.locator('#pricing').getByRole('button', { name: /Reserve my Member seat/ }).click();
    await page.getByTestId('demo-dialog').getByRole('link', { name: /Get my free score/ }).click();
    await expect(page).toHaveURL(/\/scorecard$/);
    await expect(page.getByTestId('demo-dialog')).toBeHidden();
  });

  // AC-PAY-1 says the dialog is titled "Reserve your spot". The copy module titles it "Reservations open soon" for every opener.
  test('AC-PAY-1 the dialog title is "Reserve your spot"', async ({ page }) => {
    await page.goto('/');
    await page.locator('#pricing').getByRole('button', { name: /Reserve my Member seat/ }).click();
    await expect(page.getByTestId('demo-dialog')).toHaveAccessibleName('Reserve your spot');
  });
});
