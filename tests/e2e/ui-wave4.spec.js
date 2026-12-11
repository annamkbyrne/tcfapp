// Wave 4 UI: leave and retake confirm dialogs, the Scorecard status region, the HelpLine (WCAG 3.2.6), the "missing an @" message.
import { test, expect, ANSWERS, startScorecard, answerByPointer, fillDetails } from './fixtures.mjs';

const SAVE_OK = { id: 's', score: 67, stage: 'loan-ready', stageLabel: 'III. Loan-ready', recommendedPlan: 'x', topFixes: [6, 8, 3] };

test.describe('Scorecard leave and retake confirms', () => {
  test('Close with nothing answered leaves at once (no dialog)', async ({ page }) => {
    await page.goto('/scorecard');
    await page.getByRole('link', { name: 'Close' }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('Close mid-quiz asks first: Stay is the default focus, Escape stays, focus returns, Leave goes home', async ({ page }) => {
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.mixed.slice(0, 1));
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 2 of 8');
    await page.getByRole('button', { name: /Back/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 1 of 8');
    const close = page.getByRole('link', { name: 'Close' });
    await close.focus();
    await page.keyboard.press('Enter');
    const dlg = page.locator('dialog.confirm-dialog[open]');
    await expect(dlg).toBeVisible();
    await expect(dlg).toHaveAccessibleName('Leave the scorecard?');
    await expect(dlg).toHaveAccessibleDescription(/answers aren.t saved/);
    await expect(dlg.getByRole('button', { name: 'Stay and keep going' })).toBeFocused();
    await expect(dlg.locator('input, select, textarea')).toHaveCount(0);
    // focus stays inside
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => { const a = document.activeElement; return a === document.body || !!a.closest('dialog[open]'); })).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
    await expect(page).toHaveURL(/\/scorecard$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 1 of 8');
    await expect(page.locator('input[name="q1"]:checked')).toHaveCount(1); // her answer is still there
    // Leave
    await close.click();
    await dlg.getByRole('button', { name: 'Leave' }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('Retake while a save is pending asks first; Wait keeps the results, Retake anyway restarts at the intro', async ({ page }) => {
    let calls = 0;
    let release;
    const gate = new Promise((r) => { release = r; });
    await page.route('**/api/scorecard', async (route) => {
      calls++;
      if (calls === 1) return route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"save_failed"}' });
      await gate; // the retry hangs until released, so the save is "pending"
      return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(SAVE_OK) });
    });
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.mixed);
    await fillDetails(page);
    await page.getByRole('button', { name: /Show my results/ }).click();
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect.poll(() => calls).toBe(2);
    await page.getByRole('button', { name: 'Retake the scorecard' }).click();
    const dlg = page.locator('dialog.confirm-dialog[open]');
    await expect(dlg).toBeVisible();
    await expect(dlg.getByRole('heading', { level: 2 })).toHaveText('Retake the scorecard?');
    await expect(dlg.getByRole('button', { name: 'Wait for the save' })).toBeFocused();
    await dlg.getByRole('button', { name: 'Wait for the save' }).click();
    await expect(dlg).toBeHidden();
    await expect(page.getByTestId('score')).toBeVisible();
    release();
    await expect(page.locator('.save-status')).toContainText('saved');
    // saved: retake no longer asks
    await page.getByRole('button', { name: 'Retake the scorecard' }).click();
    await expect(dlg).toBeHidden();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Are you funding-ready?');
  });

  test('Retake anyway during a pending save restarts at the intro', async ({ page }) => {
    let calls = 0;
    await page.route('**/api/scorecard', async (route) => {
      calls++;
      if (calls === 1) return route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
      return new Promise(() => {}); // never answers
    });
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.mixed);
    await fillDetails(page);
    await page.getByRole('button', { name: /Show my results/ }).click();
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect.poll(() => calls).toBe(2);
    await page.getByRole('button', { name: 'Retake the scorecard' }).click();
    await page.locator('dialog.confirm-dialog[open]').getByRole('button', { name: 'Retake anyway' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Are you funding-ready?');
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  });
});

test.describe('Scorecard status region and messages', () => {
  test('a polite status region announces "Saving your results" then "Your results are ready."', async ({ page }) => {
    let release;
    const gate = new Promise((r) => { release = r; });
    await page.route('**/api/scorecard', async (route) => { await gate; return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(SAVE_OK) }); });
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.mixed);
    await fillDetails(page);
    const region = page.locator('.sc-page > p.sr-only[role=status]');
    await expect(region).toHaveAttribute('aria-live', 'polite');
    await page.getByRole('button', { name: /Show my results/ }).click({ force: true });
    await expect(region).toHaveText('Saving your results');
    await expect(page.getByRole('button', { name: /Saving/ })).toHaveAttribute('aria-busy', 'true');
    release();
    await expect(region).toHaveText('Your results are ready.');
    await expect(page.getByTestId('score')).toBeVisible();
  });

  test('AC-SC-3.3 an email with no @ says it is missing an @, next to the field, linked and announced', async ({ page }) => {
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.mixed);
    await page.getByLabel('First name').fill('Tess');
    await page.getByLabel('Email').fill('tess.example.com');
    await page.getByLabel('Email').blur();
    await expect(page.locator('#sc-email-err')).toContainText(/missing an @/i);
    await expect(page.getByLabel('Email')).toHaveAccessibleDescription(/missing an @/i);
    await expect(page.locator('.sr-only[role=status]').filter({ hasText: /problem/ })).toHaveText(/Check the 1 problem/);
    await page.getByLabel('Email').fill('tess@example');
    await page.getByLabel('Email').blur();
    await expect(page.locator('#sc-email-err')).not.toContainText(/missing an @/i); // has an @, so the general message
  });
});

test.describe('HelpLine (WCAG 3.2.6 consistent help)', () => {
  const read = async (page) => { await expect(page.locator('aside.help-line')).toHaveCount(1); return readNow(page); };
  const readNow = (page) => page.evaluate(() => {
    const a = document.querySelector('aside.help-line');
    const all = [...document.querySelectorAll('a, button, input, select, summary')].filter((e) => e.getClientRects().length);
    const trig = a.querySelector('button');
    return { label: a.getAttribute('aria-label'), text: a.innerText.replace(/\s+/g, ' ').trim(), trigger: trig.textContent.trim(),
      // position among the page's controls, counted from the end
      fromEnd: all.length - all.indexOf(trig) };
  });

  test('the same help line, wording and trigger appear on / and /scorecard, near the end of the page; the trigger opens the message-only dialog', async ({ page, watch }) => {
    await page.goto('/');
    const landing = await read(page);
    await page.goto('/scorecard');
    const sc = await read(page);
    expect(sc.label).toBe(landing.label);
    expect(sc.text).toBe(landing.text);
    expect(sc.trigger).toBe(landing.trigger);
    expect(landing.fromEnd, 'landing: help trigger is among the last controls').toBeLessThanOrEqual(4);
    expect(sc.fromEnd, 'scorecard: help trigger is among the last controls').toBeLessThanOrEqual(4);
    await page.waitForLoadState('networkidle');
    const before = watch.requests.length;
    await page.locator('aside.help-line button').click();
    const dlg = page.getByTestId('demo-dialog');
    await expect(dlg).toContainText('Demo: email help opens soon. Nothing is stored.');
    await expect(dlg.locator('input, select, textarea, form')).toHaveCount(0);
    expect(watch.requests.slice(before)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.locator('aside.help-line button')).toBeFocused();
  });

  test('the help line is a labelled complementary landmark and its button is at least 24x24', async ({ page }) => {
    await page.goto('/scorecard');
    const aside = page.getByRole('complementary', { name: 'Help' });
    await expect(aside).toHaveCount(1);
    const b = await aside.getByRole('button').boundingBox();
    expect(b.width).toBeGreaterThanOrEqual(24);
    expect(b.height).toBeGreaterThanOrEqual(24);
  });
});

test.describe('confirm dialogs: names and ids', () => {
  test('no duplicate ids on /scorecard (each dialog needs its own title id)', async ({ page }) => {
    await startScorecard(page);
    const dups = await page.evaluate(() => { const seen = {}; for (const e of document.querySelectorAll('[id]')) seen[e.id] = (seen[e.id] || 0) + 1; return Object.entries(seen).filter(([, n]) => n > 1).map(([id, n]) => `${id} x${n}`); });
    expect(dups).toEqual([]);
  });

  test('the Retake dialog is named "Retake the scorecard?" and described by its own text', async ({ page }) => {
    let calls = 0;
    await page.route('**/api/scorecard', (route) => { calls++; return calls === 1 ? route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }) : new Promise(() => {}); });
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.mixed);
    await fillDetails(page);
    await page.getByRole('button', { name: /Show my results/ }).click();
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect.poll(() => calls).toBe(2);
    await page.getByRole('button', { name: 'Retake the scorecard' }).click();
    const dlg = page.locator('dialog.confirm-dialog[open]');
    await expect(dlg).toHaveAccessibleName('Retake the scorecard?');
    await expect(dlg).toHaveAccessibleDescription(/Your score is still saving/);
  });
});
