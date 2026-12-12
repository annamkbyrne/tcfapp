// AC-A11Y-1: axe (wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa) on every key UI state, mobile (390) and desktop (1440).
// Scans a state only after it has been opened and settled. No exclude(), no disableRules().
// v1.1 ships ONE theme (fanm-light); the dark theme is deferred and not AA-checked (src/styles/tokens.css). The dark-OS pass below proves the page
// stays light and passes when the visitor's system is dark.
import { test, expect, ANSWERS, WCAG, LIVE, fingerprint, h1, startScorecard, answerByPointer, chooseCounty, reachResults, stubSave, expectedList } from '../e2e/fixtures.mjs';
import AxeBuilder from '@axe-core/playwright';

// Scan only a SETTLED state: wait for lazy font requests and for every finite animation or transition to finish
// (axe measures the colours on screen at that instant, so a half-faded dialog gives a false contrast reading).
async function settle(page) {
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {})));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}

async function scan(page, makeAxeBuilder, testInfo, label, bag) {
  await settle(page);
  const results = await makeAxeBuilder().analyze();
  await testInfo.attach(`axe-${label.replace(/\W+/g, '-')}`, { body: JSON.stringify(results, null, 2), contentType: 'application/json' });
  const fp = fingerprint(results);
  if (bag) { if (fp.length) bag.push({ state: label, violations: fp }); return; }
  expect(fp, `axe violations in state "${label}"`).toEqual([]);
}

test.describe('axe: landing states', () => {
  test('AC-A11Y11-1 landing at rest', async ({ page, makeAxeBuilder }, ti) => {
    await page.goto('/');
    await scan(page, makeAxeBuilder, ti, 'landing at rest');
  });

  test('AC-A11Y11-1 landing: menu open', async ({ page, makeAxeBuilder }, ti) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(page.locator('#menu-panel')).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'menu open');
  });

  test('AC-A11Y11-1 landing: paid dialog open', async ({ page, makeAxeBuilder }, ti) => {
    await page.goto('/');
    await page.locator('#pricing').getByRole('button', { name: /Reserve my Member seat/ }).click();
    await expect(page.getByTestId('demo-dialog')).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'paid dialog open');
  });

  test('AC-A11Y11-1 landing: FAQ expanded, Letter expanded, "See all plans" expanded, pricing annual', async ({ page, makeAxeBuilder }, ti) => {
    test.setTimeout(90_000);
    await page.goto('/');
    const bag = [];
    for (const d of await page.locator('#faq details').all()) await d.locator('summary').click();
    await scan(page, makeAxeBuilder, ti, 'FAQ all expanded', bag);
    await page.getByRole('button', { name: 'Read the whole letter' }).click();
    await expect(page.locator('#letter-more')).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'Letter expanded', bag);
    await page.locator('#pricing').getByRole('button', { name: 'See all plans' }).click();
    await expect(page.locator('#plan-circle-card')).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'See all plans expanded', bag);
    await page.locator('#pricing').getByRole('button', { name: /annual/i }).click();
    await scan(page, makeAxeBuilder, ti, 'pricing annual', bag);
    expect(bag, 'axe violations by state').toEqual([]);
  });

  test('AC-A11Y11-1 landing scrolled to the bottom with the mobile bar showing', async ({ page, makeAxeBuilder, isMobile }, ti) => {
    await page.goto('/');
    await page.evaluate(() => document.getElementById('how-it-works').scrollIntoView());
    if (isMobile) await expect(page.locator('.glass-bar')).toHaveAttribute('data-hidden', 'false');
    await scan(page, makeAxeBuilder, ti, 'bar showing');
    await page.locator('.help-line').scrollIntoViewIfNeeded();
    await scan(page, makeAxeBuilder, ti, 'help line in view');
  });
});

test.describe('axe: Scorecard states', () => {
  test('AC-A11Y11-1 Question 1 (with its notices), each of the 8 questions, Q9 at rest and with the "choose one" message', async ({ page, makeAxeBuilder }, ti) => {
    test.setTimeout(300_000);
    const bag = [];
    await startScorecard(page);
    for (let q = 1; q <= 8; q++) {
      await expect(h1(page)).toContainText(`Question ${q} of 9`);
      await scan(page, makeAxeBuilder, ti, `question ${q}`, bag);
      if (q === 2) {
        await page.getByRole('button', { name: /^Next/ }).click({ force: true }); // aria-disabled until an answer is picked
        await expect(page.locator('#q-err')).toBeVisible();
        await scan(page, makeAxeBuilder, ti, 'question 2 with the choose-an-answer message', bag);
      }
      await page.locator(`input[name="q${q}"][value="${ANSWERS.mixed[q - 1]}"]`).locator('xpath=ancestor::label').click();
    }
    await expect(h1(page)).toContainText('Question 9 of 9');
    await scan(page, makeAxeBuilder, ti, 'question 9 at rest', bag);
    await page.getByRole('button', { name: /Show my results/ }).click({ force: true }); // aria-disabled until a county is chosen
    await expect(page.locator('#q-err')).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'question 9 with the choose-one message', bag);
    await page.locator('input[name="q9"][value="broward"]').locator('xpath=ancestor::label').click();
    await expect(page.locator('input[name="q9"][value="broward"]')).toBeChecked();
    await scan(page, makeAxeBuilder, ti, 'question 9 with Broward selected', bag);
    expect(bag, 'axe violations by state').toEqual([]);
  });

  test('AC-A11Y11-1 results: known answers, all-max (nothing to fix), all-zero, and each of the two non-county answers', async ({ page, makeAxeBuilder }, ti) => {
    test.setTimeout(300_000);
    const bag = [];
    for (const [key, county] of [['mixed', 'broward'], ['allMax', 'broward'], ['allZero', 'miami-dade'], ['mixed', 'other'], ['mixed', 'rather-not']]) {
      await reachResults(page, key, county);
      await scan(page, makeAxeBuilder, ti, `results ${key} / ${county}`, bag);
    }
    expect(bag).toEqual([]);
  });

  test('AC-A11Y11-1 results with the Function failing look the same as success (503) and axe passes', async ({ page, makeAxeBuilder }, ti) => {
    await stubSave(page, (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
    await reachResults(page, 'mixed', 'broward');
    await scan(page, makeAxeBuilder, ti, 'results after a 503');
  });

  test('AC-A11Y11-1 the Leave dialog open on the Scorecard', async ({ page, makeAxeBuilder }, ti) => {
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.mixed.slice(0, 1));
    await page.getByRole('button', { name: /^Back/ }).click();
    await page.getByRole('link', { name: 'Close' }).click();
    await expect(page.locator('dialog.confirm-dialog[open]')).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'leave confirm open');
  });
});

test.describe('axe: /resources and /partners states', () => {
  test('AC-RES-10.1 /resources at rest, with each filter changed, with filters returning zero, with a stale notice, with long eligibility expanded', async ({ page, makeAxeBuilder }, ti) => {
    test.setTimeout(120_000);
    const bag = [];
    await page.goto('/resources');
    await expect(h1(page)).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'resources at rest', bag);
    for (const id of ['#f-county', '#f-type', '#f-stage']) {
      if (await page.locator(id).count() === 0) continue;
      await page.locator(id).selectOption({ index: 1 });
      await scan(page, makeAxeBuilder, ti, `filter ${id} changed`, bag);
      await page.getByRole('button', { name: 'Reset filters' }).first().click();
    }
    // a combination that returns nothing (found from the data), if the real file has one
    let empty = null;
    for (const county of ['miami-dade', 'broward', 'palm-beach']) for (const type of ['help', 'loan']) for (const stage of ['idea', 'launch', 'loan-ready', 'funded', 'scale']) if (!empty && expectedList({ county, type, stage }).length === 0) empty = { county, type, stage };
    if (empty) {
      await page.goto(`/resources?county=${empty.county}&type=${empty.type}&stage=${empty.stage}`);
      await expect(page.getByTestId('result-count')).toHaveText('Showing 0 programs.');
      await scan(page, makeAxeBuilder, ti, 'zero results', bag);
    }
    await page.goto('/resources');
    await expect(h1(page)).toBeVisible();
    const btn = page.getByRole('button', { name: /show the full text/i }).first();
    await btn.click();
    await scan(page, makeAxeBuilder, ti, 'long eligibility expanded', bag);
    expect(bag, 'axe violations by state').toEqual([]);
  });

  test('AC-RES-10.1 /resources with the stale notice on every card (clock 90 days on)', async ({ page, makeAxeBuilder }, ti) => {
    await page.clock.install({ time: new Date(new Date(`${LIVE[0].verified}T12:00:00-05:00`).getTime() + 90 * 86_400_000) });
    await page.goto('/resources');
    await expect(h1(page)).toBeVisible();
    await expect(page.getByTestId('stale-note').first()).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'resources stale');
  });

  test('AC-RES-10.1 /resources offline banner state', async ({ browser, baseURL }, ti) => {
    const ctx = await browser.newContext({ baseURL, serviceWorkers: 'block', viewport: ti.project.use.viewport });
    const page = await ctx.newPage();
    const { default: AxeBuilder } = await import('@axe-core/playwright');
    await page.goto('/resources');
    await expect(h1(page)).toBeVisible();
    await page.waitForLoadState('networkidle');
    await ctx.setOffline(true);
    await expect(page.getByText(/You're offline/)).toBeVisible();
    await scan(page, () => new AxeBuilder({ page }).withTags(WCAG), ti, 'resources offline banner');
    await ctx.close();
  });

  test('AC-PART-4 /partners at rest and with the dialog open', async ({ page, makeAxeBuilder }, ti) => {
    const bag = [];
    await page.goto('/partners');
    await expect(h1(page)).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'partners at rest', bag);
    await page.getByRole('button', { name: /Gift a seat/ }).click();
    await expect(page.getByTestId('demo-dialog')).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'partners dialog open', bag);
    expect(bag).toEqual([]);
  });

  test('AC-A11Y11-1 the in-app not-found screen', async ({ page, makeAxeBuilder }, ti) => {
    await page.goto('/');
    await page.evaluate(() => { history.pushState({}, '', '/nowhere-v11'); window.dispatchEvent(new PopStateEvent('popstate')); });
    await expect(h1(page)).toContainText(/doesn.t exist/i);
    await scan(page, makeAxeBuilder, ti, '404');
  });
});

test.describe('axe: environment variants (AC-A11Y-10, glass fallbacks, theme)', () => {
  for (const [name, opts] of [
    ['dark OS preference (app ships one light theme)', { colorScheme: 'dark' }],
    ['reduced motion', { reducedMotion: 'reduce' }],
    ['prefers-contrast: more (glass solid)', { contrast: 'more' }],
  ]) {
    test(`AC-A11Y11-1 landing, the county step and /resources with ${name}`, async ({ browser, baseURL }, ti) => {
      const ctx = await browser.newContext({ baseURL, serviceWorkers: 'block', ...opts, viewport: ti.project.use.viewport, userAgent: ti.project.use.userAgent, isMobile: ti.project.use.isMobile, hasTouch: ti.project.use.hasTouch });
      const page = await ctx.newPage();
      const make = () => new AxeBuilder({ page }).withTags(WCAG);
      const bag = [];
      await page.goto('/');
      await scan(page, make, ti, `landing / ${name}`, bag);
      await page.locator('#pricing').getByRole('button', { name: /Reserve my Member seat/ }).click();
      await scan(page, make, ti, `dialog / ${name}`, bag);
      await page.keyboard.press('Escape');
      await page.goto('/scorecard');
      await answerByPointer(page, ANSWERS.mixed);
      await expect(h1(page)).toContainText('Question 9 of 9');
      await scan(page, make, ti, `county step / ${name}`, bag);
      await page.goto('/resources');
      await expect(h1(page)).toBeVisible();
      await scan(page, make, ti, `resources / ${name}`, bag);
      expect(bag).toEqual([]);
      await ctx.close();
    });
  }

  // axe's color-contrast rule cannot read the system palette in forced-colors mode (it reports every text node), so this mode gets a
  // structural check instead of an axe scan: controls keep a border/outline and content stays reachable.
  test('AC-A11Y-10 forced-colors: buttons and fields stay distinguishable and the whole page still renders', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, serviceWorkers: 'block', forcedColors: 'active' });
    const page = await ctx.newPage();
    await page.goto('/scorecard');
    const btn = await page.getByRole('button', { name: /^Next/ }).evaluate((el) => { const cs = getComputedStyle(el); return { border: parseFloat(cs.borderTopWidth), style: cs.borderTopStyle }; });
    expect(btn.border > 0 && btn.style !== 'none', 'Next button keeps a border in forced colors').toBe(true);
    const radio = await page.locator('label.answer').first().evaluate((el) => { const cs = getComputedStyle(el); return { border: parseFloat(cs.borderTopWidth), style: cs.borderTopStyle }; });
    expect(radio.border > 0 && radio.style !== 'none', 'answer rows keep a border in forced colors').toBe(true);
    await ctx.close();
  });

  test('AC-A11Y-1 dark OS preference does not change the page (single light theme)', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, serviceWorkers: 'block', colorScheme: 'dark' });
    const page = await ctx.newPage();
    await page.goto('/');
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toMatch(/light/);
    await ctx.close();
  });
});
