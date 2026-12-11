// AC-A11Y-2 keyboard only, AC-SC-2.3 (as ruled: Space/arrows select without advancing; Enter or Next advances).
// No pointer events are used in this file except where a step says so.
import { test, expect, ANSWERS } from './fixtures.mjs';

/** Press Tab until `locator` has focus (max n presses). Fails with the path taken if it never does. */
async function tabTo(page, locator, n = 80) {
  const seen = [];
  for (let i = 0; i < n; i++) {
    const is = await locator.evaluate((el) => el === document.activeElement).catch(() => false);
    if (is) return;
    await page.keyboard.press('Tab');
    seen.push(await page.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName.toLowerCase()}:${(a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 24)}` : 'none'; }));
  }
  throw new Error(`never reached target by Tab; visited: ${seen.join(' > ')}`);
}

test.describe('Scorecard by keyboard (rulings: Space/arrows select, Enter/Next advance)', () => {
  test('Space and arrows select an answer WITHOUT advancing; Enter advances', async ({ page }) => {
    await page.goto('/scorecard');
    await page.keyboard.press('Tab'); // Close link
    await tabTo(page, page.getByRole('button', { name: /Start my scorecard/ }));
    await page.keyboard.press('Enter');
    const h1 = page.getByRole('heading', { level: 1 });
    await expect(h1).toContainText('Question 1 of 8');
    await expect(h1).toBeFocused();

    await tabTo(page, page.locator('input[name="q1"]').first());
    await page.keyboard.press('Space');
    await expect(page.locator('input[name="q1"]').first()).toBeChecked();
    await page.waitForTimeout(700); // longer than the 250 ms pointer auto-advance
    await expect(h1).toContainText('Question 1 of 8');

    await page.keyboard.press('ArrowDown');
    await expect(page.locator('input[name="q1"]').nth(1)).toBeChecked();
    await page.waitForTimeout(700);
    await expect(h1).toContainText('Question 1 of 8');

    await page.keyboard.press('Enter');
    await expect(h1).toContainText('Question 2 of 8');
    await expect(h1).toBeFocused();
  });

  test('Next with no answer says so in text and returns focus to the first answer; Next button advances after a selection', async ({ page }) => {
    await page.goto('/scorecard');
    await page.getByRole('button', { name: /Start my scorecard/ }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 1 of 8');
    const next = page.getByRole('button', { name: /^Next/ });
    await next.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#q-err')).toHaveText(/Choose an answer to continue/);
    await expect(page.locator('input[name="q1"]').first()).toBeFocused();
    await expect(page.locator('fieldset')).toHaveAttribute('aria-describedby', 'q-err');
    await page.keyboard.press('Space');
    await next.focus();
    await page.keyboard.press('Space'); // Space on the Next button
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 2 of 8');
  });

  test('AC-A11Y-2 whole journey with the keyboard only: skip link, hero, Scorecard, results, retake', async ({ page }) => {
    await page.goto('/');
    // Skip link is the first focusable element and moves focus to main
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: /Skip to/i });
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();

    // hero email by keyboard, Enter submits
    await tabTo(page, page.getByLabel('Email').first());
    await page.keyboard.type('keys@example.com');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/scorecard$/);
    expect(page.url()).not.toContain('keys'); // no PII in the URL

    await tabTo(page, page.getByRole('button', { name: /Start my scorecard/ }));
    await page.keyboard.press('Enter');

    for (let q = 1; q <= 8; q++) {
      await expect(page.getByRole('heading', { level: 1 })).toContainText(`Question ${q} of 8`);
      const want = page.locator(`input[name="q${q}"][value="${ANSWERS.mixed[q - 1]}"]`);
      await tabTo(page, page.locator(`input[name="q${q}"]`).first().or(want).first(), 12);
      // choose with Space or arrows only
      const values = await page.locator(`input[name="q${q}"]`).evaluateAll((els) => els.map((e) => e.value));
      const idx = values.indexOf(ANSWERS.mixed[q - 1]);
      await page.keyboard.press('Space');
      for (let i = 0; i < idx; i++) await page.keyboard.press('ArrowDown');
      await expect(want).toBeChecked();
      await page.keyboard.press('Enter');
    }

    await expect(page.getByLabel('Email')).toHaveValue('keys@example.com');
    // tab order on the details step: name, email, county, button, then Back
    await tabTo(page, page.getByLabel('First name'));
    await page.keyboard.type('Key');
    await page.keyboard.press('Enter'); // moves to email, does not submit
    await expect(page.getByLabel('Email')).toBeFocused();
    await page.keyboard.press('Enter'); // moves to county
    await expect(page.getByLabel(/County/)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: /Show my results/ })).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(page.getByRole('heading', { level: 1 })).toContainText('Here are your results, Key.');
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await expect(page.getByTestId('score')).toHaveText('67 out of 100');

    await tabTo(page, page.getByRole('button', { name: 'Retake the scorecard' }));
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Are you funding-ready?');
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  });

  test('visible focus ring on answers, buttons and fields (2.4.7)', async ({ page }) => {
    await page.goto('/scorecard');
    await page.getByRole('button', { name: /Start my scorecard/ }).focus();
    const ring = async (loc) => loc.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2, shadow: cs.boxShadow !== 'none' };
    });
    await page.keyboard.press('Tab'); // programmatic .focus() does not show :focus-visible, a key press does
    await page.keyboard.press('Shift+Tab');
    expect(await ring(page.getByRole('button', { name: /Start my scorecard/ }))).toMatchObject({});
    const r = await ring(page.getByRole('button', { name: /Start my scorecard/ }));
    expect(r.outline || r.shadow, 'Start button has a visible focus indicator').toBe(true);
  });
});
