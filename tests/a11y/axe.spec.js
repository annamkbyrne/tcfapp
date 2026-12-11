// AC-A11Y-1: axe (wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa) on every key UI state, mobile (390) and desktop (1440).
// Scans a state only after it has been opened and settled. No exclude(), no disableRules().
// v1 ships ONE theme (fanm-light); the dark theme is deferred and not AA-checked (src/styles/tokens.css). The dark-OS pass below proves the page
// stays light and passes when the visitor's system is dark.
import { test, expect, ANSWERS, WCAG, fingerprint, startScorecard, answerByPointer, fillDetails } from '../e2e/fixtures.mjs';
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
  test('AC-A11Y-1 landing at rest', async ({ page, makeAxeBuilder }, ti) => {
    await page.goto('/');
    await scan(page, makeAxeBuilder, ti, 'landing at rest');
  });

  test('AC-A11Y-1 landing: mobile menu open', async ({ page, makeAxeBuilder, isMobile }, ti) => {
    test.skip(!isMobile, 'The menu button only exists below 1024px');
    await page.goto('/');
    await page.getByRole('button', { name: /menu/i }).first().click();
    await expect(page.locator('#menu-panel')).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'mobile menu open');
  });

  test('AC-A11Y-1 landing: paid dialog open', async ({ page, makeAxeBuilder }, ti) => {
    await page.goto('/');
    await page.locator('#pricing').getByRole('button', { name: /Reserve my Member seat/ }).click();
    await expect(page.getByTestId('demo-dialog')).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'paid dialog open');
  });

  test('AC-A11Y-1 landing: interactive states (FAQ, Make it make sense, Path, annual pricing, calculator, cards, stories)', async ({ page, makeAxeBuilder }, ti) => {
    test.setTimeout(90_000);
    await page.goto('/');
    const bag = [];
    await page.locator('#faq details').first().locator('summary').click();
    await page.locator('#faq details').nth(1).locator('summary').click();
    await scan(page, makeAxeBuilder, ti, 'FAQ expanded', bag);

    await page.locator('#sound-familiar').getByRole('button').first().click();
    await expect(page.locator('#monday-card')).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'Make it make sense expanded', bag);

    await page.locator('#path [role=tab]').nth(3).click();
    await scan(page, makeAxeBuilder, ti, 'Path stage 4', bag);

    await page.locator('#pricing').getByRole('button', { name: /annual/i }).click();
    await scan(page, makeAxeBuilder, ti, 'pricing annual', bag);

    await page.locator('#calculator').getByRole('button', { name: /^Add one to/ }).first().click();
    await page.locator('#calculator details summary').click();
    await scan(page, makeAxeBuilder, ti, 'calculator changed, assumptions open', bag);

    const next = page.locator('#what-you-get').getByRole('button', { name: /next/i });
    await next.click();
    await expect(page.locator('#what-you-get .carousel-position')).toHaveText(/2 of 6/);
    await page.waitForTimeout(600); // let the smooth scroll finish so the next click starts from the settled index
    await next.click();
    await expect(page.locator('#what-you-get .carousel-position')).toHaveText(/3 of 6/);
    await scan(page, makeAxeBuilder, ti, 'swipe cards on card 3', bag);

    const sn = page.locator('#stories').getByRole('button', { name: /next/i });
    for (let i = 2; i <= 4; i++) {
      await sn.click();
      await expect(page.locator('#stories .carousel-position')).toHaveText(new RegExp(`${i} of 4`));
      await page.waitForTimeout(600);
    }
    await scan(page, makeAxeBuilder, ti, 'stories on story 4', bag);

    await page.locator('#ticker .ticker-pause').click();
    await scan(page, makeAxeBuilder, ti, 'ticker paused', bag);

    await page.locator('#hero-email').fill('nope');
    await page.getByRole('button', { name: /Get my free matches/ }).first().click();
    await expect(page.locator('#hero-err')).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'hero email error', bag);

    await page.locator('.newsletter').getByRole('button', { name: /Subscribe/ }).click();
    await expect(page.locator('#news-err')).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'newsletter email error', bag);
    expect(bag, 'axe violations by state').toEqual([]);
  });

  test('AC-A11Y-1 landing scrolled to the bottom with the mobile Join bar showing', async ({ page, makeAxeBuilder, isMobile }, ti) => {
    await page.goto('/');
    await page.evaluate(() => document.getElementById('how-it-works').scrollIntoView());
    if (isMobile) await expect(page.locator('.glass-bar')).toHaveAttribute('data-hidden', 'false');
    await scan(page, makeAxeBuilder, ti, 'join bar showing');
  });
});

test.describe('axe: Scorecard states', () => {
  test('AC-A11Y-1 Scorecard: intro, every question, email step (rest and error), results', async ({ page, makeAxeBuilder }, ti) => {
    test.setTimeout(120_000);
    const bag = [];
    await page.goto('/scorecard');
    await scan(page, makeAxeBuilder, ti, 'scorecard intro', bag);
    await page.getByRole('button', { name: /Start my scorecard/ }).click();
    for (let q = 1; q <= 8; q++) {
      await expect(page.getByRole('heading', { level: 1 })).toContainText(`Question ${q} of 8`);
      await scan(page, makeAxeBuilder, ti, `question ${q}`, bag);
      if (q === 2) {
        // the "no answer" error state
        await page.getByRole('button', { name: /^Next/ }).click({ force: true }); // aria-disabled until an answer is picked
        await expect(page.locator('#q-err')).toBeVisible();
        await scan(page, makeAxeBuilder, ti, 'question 2 with the choose-an-answer error', bag);
      }
      // select an answer with the pointer; auto-advance
      await page.locator(`input[name="q${q}"][value="${ANSWERS.mixed[q - 1]}"]`).locator('xpath=ancestor::label').click();
    }
    await expect(page.getByRole('heading', { level: 1 })).toContainText('your results?');
    await scan(page, makeAxeBuilder, ti, 'email step at rest', bag);
    await page.getByLabel('Email').fill('nope');
    await page.getByLabel('Email').blur();
    await page.getByRole('button', { name: /Show my results/ }).click({ force: true });
    await expect(page.locator('#sc-email-err')).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'email step with errors', bag);
    await fillDetails(page);
    await page.getByRole('button', { name: /Show my results/ }).click();
    await expect(page.getByTestId('score')).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'results', bag);
    expect(bag, 'axe violations by state').toEqual([]);
  });

  test('AC-A11Y-1 results for all-max answers (nothing to fix) and all-zero', async ({ page, makeAxeBuilder }, ti) => {
    const bag = [];
    for (const key of ['allMax', 'allZero']) {
      await startScorecard(page);
      await answerByPointer(page, ANSWERS[key]);
      await fillDetails(page);
      await page.getByRole('button', { name: /Show my results/ }).click();
      await expect(page.getByTestId('score')).toBeVisible();
      await scan(page, makeAxeBuilder, ti, `results ${key}`, bag);
    }
    expect(bag).toEqual([]);
  });

  test('AC-A11Y-1 results with the demo dialog open from "Get my free matches"', async ({ page, makeAxeBuilder }, ti) => {
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.mixed);
    await fillDetails(page);
    await page.getByRole('button', { name: /Show my results/ }).click();
    await page.getByRole('button', { name: /Get my free matches/ }).click();
    await expect(page.getByTestId('demo-dialog')).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'results + dialog');
  });

  test('AC-A11Y-1 offline-submit and save-failed messages on the results screen', async ({ page, makeAxeBuilder, context }, ti) => {
    const bag = [];
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.mixed);
    await fillDetails(page);
    await context.setOffline(true);
    await page.getByRole('button', { name: /Show my results/ }).click();
    await expect(page.locator('.save-status')).toContainText("You're offline");
    await scan(page, makeAxeBuilder, ti, 'results with offline message', bag);
    await context.setOffline(false);
    await expect(page.locator('.save-status')).toContainText('saved');
    await scan(page, makeAxeBuilder, ti, 'results after recovery', bag);
    expect(bag).toEqual([]);
  });

  test('AC-A11Y-1 results after a 503 (server error message with Try again)', async ({ page, makeAxeBuilder }, ti) => {
    await page.route('**/api/scorecard', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"save_failed"}' }));
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.mixed);
    await fillDetails(page);
    await page.getByRole('button', { name: /Show my results/ }).click();
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'results with 503 message');
  });
});


test.describe('axe: wave 4 states', () => {
  test('AC-A11Y-1 Scorecard: leave confirm open, help dialog open', async ({ page, makeAxeBuilder }, ti) => {
    const bag = [];
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.mixed.slice(0, 1));
    await page.getByRole('button', { name: /Back/ }).click();
    await page.getByRole('link', { name: 'Close' }).click();
    await expect(page.locator('dialog.confirm-dialog[open]')).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'leave confirm open', bag);
    await page.keyboard.press('Escape');
    await page.locator('aside.help-line button').click();
    await expect(page.getByTestId('demo-dialog')).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'help dialog open', bag);
    await page.keyboard.press('Escape');
    expect(bag, 'axe violations by state').toEqual([]);
  });

  test('AC-A11Y-1 Scorecard results: retake confirm open while a save is pending', async ({ page, makeAxeBuilder }, ti) => {
    let calls = 0;
    await page.route('**/api/scorecard', (route) => { calls++; return calls === 1 ? route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }) : new Promise(() => {}); });
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.mixed);
    await fillDetails(page);
    await page.getByRole('button', { name: /Show my results/ }).click();
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect.poll(() => calls).toBe(2);
    await page.getByRole('button', { name: 'Retake the scorecard' }).click();
    await expect(page.locator('dialog.confirm-dialog[open]')).toBeVisible();
    await scan(page, makeAxeBuilder, ti, 'retake confirm open');
  });

  test('AC-A11Y-1 landing footer help line in view, and the email-without-@ error state', async ({ page, makeAxeBuilder }, ti) => {
    const bag = [];
    await page.goto('/');
    await page.locator('aside.help-line').scrollIntoViewIfNeeded();
    await scan(page, makeAxeBuilder, ti, 'landing help line', bag);
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.mixed);
    await page.getByLabel('First name').fill('Tess');
    await page.getByLabel('Email').fill('no-at.example.com');
    await page.getByLabel('Email').blur();
    await expect(page.locator('#sc-email-err')).toContainText(/missing an @/i);
    await scan(page, makeAxeBuilder, ti, 'email missing @', bag);
    expect(bag).toEqual([]);
  });
});

test.describe('axe: environment variants (AC-A11Y-10, glass fallbacks, theme)', () => {
  for (const [name, opts] of [
    ['dark OS preference (app ships one light theme)', { colorScheme: 'dark' }],
    ['reduced motion', { reducedMotion: 'reduce' }],
    ['prefers-contrast: more (glass solid)', { contrast: 'more' }],
  ]) {
    test(`AC-A11Y-1 landing and Scorecard intro with ${name}`, async ({ browser, baseURL }, ti) => {
      const ctx = await browser.newContext({ baseURL, serviceWorkers: 'block', ...opts, viewport: ti.project.use.viewport, userAgent: ti.project.use.userAgent, isMobile: ti.project.use.isMobile, hasTouch: ti.project.use.hasTouch });
      const page = await ctx.newPage();
      const make = () => new AxeBuilder({ page }).withTags(WCAG);
      const bag = [];
      await page.goto('/');
      await scan(page, make, ti, `landing / ${name}`, bag);
      await page.locator('#pricing').getByRole('button', { name: /Reserve my Member seat/ }).click();
      await scan(page, make, ti, `dialog / ${name}`, bag);
      await page.goto('/scorecard');
      await scan(page, make, ti, `scorecard intro / ${name}`, bag);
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
    const btn = await page.getByRole('button', { name: /Start my scorecard/ }).evaluate((el) => { const cs = getComputedStyle(el); return { border: parseFloat(cs.borderTopWidth), style: cs.borderTopStyle }; });
    expect(btn.border > 0 && btn.style !== 'none', 'primary button keeps a border in forced colors').toBe(true);
    await page.getByRole('button', { name: /Start my scorecard/ }).click();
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
