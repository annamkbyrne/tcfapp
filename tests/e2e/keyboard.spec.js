// AC-A11Y11-2 keyboard-only journey, AC-SC-2.3 / AC-SC11-1.2 (Space and arrows select without advancing; Enter or Next advances).
// No pointer events are used in this file.
import { test, expect, ANSWERS, h1, reachResults } from './fixtures.mjs';

/** Press Tab until `locator` has focus (max n presses). Fails with the path taken if it never does. */
async function tabTo(page, locator, n = 90) {
  const seen = [];
  for (let i = 0; i < n; i++) {
    if (await locator.evaluate((el) => el === document.activeElement, undefined, { timeout: 1000 }).catch(() => false)) return;
    await page.keyboard.press('Tab');
    seen.push(await page.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName.toLowerCase()}:${(a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 24)}` : 'none'; }));
  }
  throw new Error(`never reached target by Tab; visited: ${seen.join(' > ')}`);
}

test.describe('Scorecard by keyboard', () => {
  test('Space and arrows select an answer WITHOUT advancing; Enter advances', async ({ page }) => {
    await page.goto('/scorecard');
    await expect(h1(page)).toContainText('Question 1 of 9');
    await tabTo(page, page.locator('input[name="q1"]').first());
    await page.keyboard.press('Space');
    await expect(page.locator('input[name="q1"]').first()).toBeChecked();
    await page.waitForTimeout(700); // longer than the 250 ms pointer auto-advance
    await expect(h1(page)).toContainText('Question 1 of 9');
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('input[name="q1"]').nth(1)).toBeChecked();
    await page.waitForTimeout(700);
    await expect(h1(page)).toContainText('Question 1 of 9');
    await page.keyboard.press('Enter');
    await expect(h1(page)).toContainText('Question 2 of 9');
    await expect(h1(page)).toBeFocused();
  });

  test('Next with no answer says so in text and returns focus to the first answer; Next advances after a selection', async ({ page }) => {
    await page.goto('/scorecard');
    const next = page.getByRole('button', { name: /^Next/ });
    await next.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#q-err')).toHaveText(/Choose an answer to continue/);
    await expect(page.locator('input[name="q1"]').first()).toBeFocused();
    await expect(page.locator('fieldset')).toHaveAttribute('aria-describedby', 'q-err');
    await page.keyboard.press('Space');
    await next.focus();
    await page.keyboard.press('Space');
    await expect(h1(page)).toContainText('Question 2 of 9');
  });

  test('visible focus ring on the primary button when reached by keyboard (2.4.7)', async ({ page }) => {
    await page.goto('/scorecard');
    const next = page.getByRole('button', { name: /^Next/ });
    await tabTo(page, next);
    const r = await next.evaluate((el) => { const cs = getComputedStyle(el); return { outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2, shadow: cs.boxShadow !== 'none' }; });
    expect(r.outline || r.shadow, 'focused Next shows an outline of 2px or more, or a ring shadow').toBe(true);
  });
});

test.describe('AC-A11Y11-2 the whole journey with the keyboard only', () => {
  test('menu, Resources from the header, set a filter, back, Scorecard Q1 to Q9, results, the programs button, an outward link, Retake', async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto('/');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: /Skip to/i })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();

    // the menu, by keyboard: open, move through it, Escape returns focus
    const menu = page.getByRole('button', { name: 'Menu' });
    await tabTo(page, menu);
    await page.keyboard.press('Enter');
    await expect(page.locator('#menu-panel')).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.locator('#menu-panel a').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).toBeFocused();

    // Resources from the header
    const header = page.getByRole('banner').getByRole('link', { name: 'Resources' });
    await page.evaluate(() => window.scrollTo(0, 0));
    await tabTo(page, header);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/resources$/);
    await expect(h1(page)).toBeFocused();
    // set a county (a select, by keyboard) when the list offers one
    const county = page.locator('#f-county');
    if (await county.count()) {
      await county.focus();
      await page.keyboard.press('ArrowDown');
      await expect(county).not.toHaveValue('');
      await expect(county).toBeFocused();
    }
    await page.goBack();
    await expect(page.locator('h1')).toContainText(/get funded/i);

    // take the Scorecard from the hero button
    await tabTo(page, page.locator('#hero a.btn-primary'));
    await page.keyboard.press('Enter');
    await expect(h1(page)).toContainText('Question 1 of 9');
    await expect(h1(page)).toBeFocused();

    for (let q = 1; q <= 8; q++) {
      await expect(h1(page)).toContainText(`Question ${q} of 9`);
      const values = await page.locator(`input[name="q${q}"]`).evaluateAll((els) => els.map((e) => e.value));
      const idx = values.indexOf(ANSWERS.mixed[q - 1]);
      await tabTo(page, page.locator(`input[name="q${q}"]`).first(), 12);
      await page.keyboard.press('Space');
      for (let i = 0; i < idx; i++) await page.keyboard.press('ArrowDown');
      await expect(page.locator(`input[name="q${q}"][value="${ANSWERS.mixed[q - 1]}"]`)).toBeChecked();
      await page.keyboard.press('Enter');
    }
    await expect(h1(page)).toContainText('Question 9 of 9');
    await tabTo(page, page.locator('input[name="q9"]').first(), 12);
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown'); // Broward
    await expect(page.locator('input[name="q9"][value="broward"]')).toBeChecked();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('score')).toHaveText('67');
    await expect(h1(page)).toBeFocused();

    // "See programs in Broward", then an outward link, then back to Retake
    const see = page.getByRole('link', { name: /See programs in Broward/ });
    await tabTo(page, see);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/resources\?/);
    await expect(h1(page)).toBeFocused();
    const out = page.locator('[data-testid=program-card] a').first();
    await tabTo(page, out, 120);
    await expect(out).toHaveAttribute('target', '_blank');
    // Back from /resources lands on a fresh Question 1: nothing about the answers is kept in the browser (privacy), so there is no stale results screen.
    await page.goBack();
    await expect(h1(page)).toContainText('Question 1 of 9');
  });

  test('Retake the scorecard by keyboard: Tab to the button, Enter, and focus lands on the Question 1 heading', async ({ page }) => {
    await reachResults(page, 'mixed', 'broward');
    await tabTo(page, page.getByRole('button', { name: 'Retake the scorecard' }));
    await page.keyboard.press('Enter');
    await expect(h1(page)).toContainText('Question 1 of 9');
    await expect(h1(page)).toBeFocused();
  });

  test('a dialog is the only focus trap: the paid dialog closes with Escape and returns focus to its opener', async ({ page }) => {
    await page.goto('/');
    const btn = page.locator('#pricing').getByRole('button', { name: /Reserve my Member seat|Member/ }).first();
    await btn.scrollIntoViewIfNeeded();
    await btn.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('demo-dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(btn).toBeFocused();
  });
});
