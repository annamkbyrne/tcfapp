// AC-PAY-1..6 and Ruling 1: paid and not-built buttons open ONE shared demo dialog: no inputs, zero network requests.
import { test, expect } from './fixtures.mjs';

// Every paid opener on the landing page (v1.1). Circle sits behind "See all plans", so the test opens that first.
// "Become a founding Giver" and "Gift a seat" moved to /partners (partners.spec.js covers them).
const OPENERS = [
  ['#pricing', /Reserve my founding spot/],
  ['#pricing', /Reserve my Member seat/],
  ['#pricing', /Reserve my Circle spot/],
];
async function reveal(page) { await page.locator('#pricing').getByRole('button', { name: 'See all plans' }).click(); }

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
      await reveal(page);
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
    await reveal(page);
    for (const [section, name] of OPENERS) {
      const o = page.locator(section).getByRole('button', { name }).first();
      await o.scrollIntoViewIfNeeded();
      await o.click();
      await page.keyboard.press('Escape');
    }
    await page.waitForLoadState('networkidle');
    expect(watch.requests.filter((r) => /\/api\/|\/\.netlify\//.test(r.url))).toEqual([]);
  });

  test('no link anywhere is a dead "#footer" stand-in: every route has only real links (AC-HARD-10)', async ({ page }) => {
    for (const path of ['/', '/resources', '/partners']) {
      await page.goto(path);
      await expect(page.locator('a[href="#footer"], a[href="#"]'), path).toHaveCount(0);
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
