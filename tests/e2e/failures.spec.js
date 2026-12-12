// AC-SC11-7 (silent save) and AC-SC-6.3/6.4/6.5 (kept). Replaces the v1 save-banner, Try again and offline-message tests, which were
// retired with the feature (not skipped): the app has no such message any more, so the new tests assert that none ever appears.
import { test, expect, EXPECT, h1, reachResults, stubSave } from './fixtures.mjs';

const json = (status, body = '{"error":"stack at /srv/app.js:1 secret"}') => (route) => route.fulfill({ status, contentType: 'application/json', body });
const NOISE = /sav(ing|ed)|offline|try again|went wrong|couldn.t|didn.t save|lot of tries|back online|\berror\b|retry|spinner/i;

/** The results, the one button and the programs must all be there, and no saving message of any kind. */
async function expectCleanResults(page, key = 'mixed') {
  await expect(page.getByTestId('score')).toHaveText(String(EXPECT[key].score));
  await expect(h1(page)).toHaveText(`You're at ${EXPECT[key].score} out of 100.`);
  await expect(page.locator('main a.btn-primary')).toHaveCount(1);
  await expect(page.locator('#r-programs')).toBeVisible();
  await expect(page.getByRole('button', { name: /Try again|Saving|Retry/ })).toHaveCount(0);
  await expect(page.locator('[role=alert], .save-status, progress:not(.meter), [aria-busy=true]')).toHaveCount(0);
  const visible = await page.locator('main').innerText();
  expect(visible.match(NOISE), `a saving or error message appeared: ${visible.match(NOISE)?.[0]}`).toBeNull();
  const status = page.locator('[role=status][aria-live=polite]').filter({ hasText: /\w/ });
  await expect(status).toHaveText('Your results are ready.');
}

test.describe('AC-SC11-7.1 any outcome of the POST: results at once, no message, spinner or Try again', () => {
  for (const status of [500, 503, 429, 400, 403, 413, 415]) {
    test(`AC-SC11-7.1 / 6.4 the Function answers ${status}: results, button and programs render; nothing about saving; no server text`, async ({ page }) => {
      await stubSave(page, json(status));
      await reachResults(page, 'mixed', 'broward');
      await expectCleanResults(page);
      await expect(page.locator('body')).not.toContainText('/srv/app.js');
      await expect(page.locator('body')).not.toContainText('secret');
    });
  }

  test('AC-SC11-7.1 a network error (route abort): results, no message', async ({ page }) => {
    await stubSave(page, (route) => route.abort('failed'));
    await reachResults(page, 'mixed', 'broward');
    await expectCleanResults(page);
  });

  test('AC-SC11-7.1 really offline (context.setOffline) before the last tap: results and programs still render, nothing says offline', async ({ page, context }) => {
    await page.goto('/scorecard');
    await expect(h1(page)).toContainText('Question 1 of 9'); // the lazy chunk is loaded before the network goes away
    await context.setOffline(true);
    for (const [i, a] of ['llc-ein', 'business-only', 'monthly', 'one', '2k-10k', 'rough', 'one-page', 'prefer-not'].entries()) {
      await page.locator(`input[name="q${i + 1}"][value="${a}"]`).locator('xpath=ancestor::label').click();
    }
    await page.locator('input[name="q9"][value="broward"]').locator('xpath=ancestor::label').click();
    const next = page.getByRole('button', { name: /Show my results/ });
    if (await page.getByTestId('score').count() === 0) await next.click({ timeout: 2000 }).catch(() => {});
    await expectCleanResults(page);
    await expect(page.locator('section[aria-labelledby=r-programs] [data-testid=program-card]').first()).toBeVisible(); // the bundled list needs no network
    await context.setOffline(false);
  });

  test('AC-SC11-7.1 a request that never answers (10 s timeout): results at once and still no message after the timeout', async ({ page }) => {
    test.setTimeout(45_000);
    await stubSave(page, () => { /* never answers */ });
    await reachResults(page, 'mixed', 'broward');
    await expectCleanResults(page);
    await page.waitForTimeout(11_000);
    await expectCleanResults(page);
  });
});

test.describe('AC-SC11-7.2 one automatic retry, on the online event, never a loop', () => {
  for (const status of [503, 429, 500]) {
    test(`AC-SC11-7.2 ${status}: the same body is sent once more when the browser fires "online", then never again`, async ({ page }) => {
      const seen = await stubSave(page, json(status, '{}'));
      await reachResults(page, 'mixed', 'broward');
      await expect.poll(() => seen.length).toBe(1);
      await page.evaluate(() => window.dispatchEvent(new Event('online')));
      await expect.poll(() => seen.length).toBe(2);
      expect(seen[1]).toBe(seen[0]);
      await page.evaluate(() => window.dispatchEvent(new Event('online')));
      await page.waitForTimeout(800);
      expect(seen.length, 'no third request').toBe(2);
      await expectCleanResults(page);
    });
  }

  test('AC-SC11-7.2 a network error then really going back online: exactly one retry, and the record is stored', async ({ page, context, request }) => {
    const seen = [];
    page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/scorecard')) seen.push(r.postData()); });
    await page.goto('/scorecard');
    await expect(h1(page)).toContainText('Question 1 of 9');
    await context.setOffline(true);
    for (const [i, a] of ['llc-ein', 'business-only', 'monthly', 'one', '2k-10k', 'rough', 'one-page', 'prefer-not'].entries()) {
      await page.locator(`input[name="q${i + 1}"][value="${a}"]`).locator('xpath=ancestor::label').click();
    }
    await page.locator('input[name="q9"][value="miami-dade"]').locator('xpath=ancestor::label').click();
    if (await page.getByTestId('score').count() === 0) await page.getByRole('button', { name: /Show my results/ }).click({ timeout: 2000 }).catch(() => {});
    await expect(page.getByTestId('score')).toBeVisible();
    await context.setOffline(false);
    await expect.poll(() => seen.length, 'the automatic retry on the online event').toBe(2);
    await page.waitForTimeout(800);
    expect(seen.length, 'only one retry').toBe(2);
    expect(seen[1]).toBe(seen[0]);
    await expectCleanResults(page);
    const recs = (await (await request.get('/__test/records')).json()).records.map((r) => r[1]);
    expect(recs.some((r) => r.county === 'miami-dade' && r.score === 67)).toBe(true);
  });

  for (const status of [400, 403, 413, 415]) {
    test(`AC-SC11-7.2 / AC-SC-6.3 ${status}: no retry, even when the browser fires "online"`, async ({ page }) => {
      const seen = await stubSave(page, json(status));
      await reachResults(page, 'mixed', 'broward');
      await page.evaluate(() => window.dispatchEvent(new Event('online')));
      await page.waitForTimeout(800);
      expect(seen.length).toBe(1);
    });
  }

  // The acceptance text also says "or after the first failure if already online". The app waits for an event that never comes
  // when she is already online (security review F-8). This test states the criterion as written.
  test('AC-SC11-7.2 a 503 while already online is retried once without needing an online event', async ({ page }) => {
    const seen = await stubSave(page, json(503, '{}'));
    await reachResults(page, 'mixed', 'broward');
    await expect.poll(() => seen.length, 'a retry after the first failure when already online').toBe(2);
    await page.waitForTimeout(800);
    expect(seen.length).toBe(2);
  });

  test('AC-SC11-7.2 leaving the page cancels a pending retry (no request after she has left)', async ({ page }) => {
    const seen = await stubSave(page, json(503, '{}'));
    await reachResults(page, 'mixed', 'broward');
    await page.getByRole('link', { name: 'Close' }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await page.waitForTimeout(600);
    expect(seen.length, 'one POST in total').toBe(1);
  });
});

test.describe('AC-SC-6.5 nothing in browser storage', () => {
  test('AC-SC-6.5 a failed save leaves localStorage, sessionStorage and IndexedDB empty; a reload restarts at Question 1', async ({ page }) => {
    await stubSave(page, json(503, '{}'));
    await reachResults(page, 'mixed', 'broward');
    const dump = await page.evaluate(async () => ({ local: localStorage.length, session: sessionStorage.length, idb: (await indexedDB.databases?.())?.length ?? 0 }));
    expect(dump).toEqual({ local: 0, session: 0, idb: 0 });
    await page.reload();
    await expect(h1(page)).toContainText('Question 1 of 9');
  });
});
