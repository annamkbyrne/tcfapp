// AC-SC-6 / AC-PWA-6: failed-save paths. The local result always shows; the message is announced; Try again re-sends the same body.
// 503 / 429 / network failure / timeout are stubbed with page.route (the real handler is covered by tests/function and scorecard.spec.js).
import { test, expect, ANSWERS, fillDetails, startScorecard, answerByPointer } from './fixtures.mjs';

async function toDetails(page, key = 'mixed') {
  await startScorecard(page);
  await answerByPointer(page, ANSWERS[key]);
  await fillDetails(page, { name: 'Tess', email: 'fail@example.com', county: 'palm-beach' });
}
const submit = (page) => page.getByRole('button', { name: /Show my results/ }).click();

test.describe('failed saves keep her result on screen', () => {
  for (const [status, text] of [[503, /didn't save this time/], [500, /didn't save this time/], [429, /lot of tries/]]) {
    test(`AC-SC-6.1 stub ${status}: local result, announced message, Try again re-sends the same body and recovers`, async ({ page }) => {
      const bodies = [];
      let fail = true;
      await page.route('**/api/scorecard', async (route) => {
        bodies.push(route.request().postData());
        if (fail) return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ error: 'x' }) });
        return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 'srv', score: 67, stage: 'loan-ready', stageLabel: 'III. Loan-ready', recommendedPlan: 'member-founding-90-days', topFixes: [6, 8, 3] }) });
      });
      await toDetails(page);
      await submit(page);
      await expect(page.getByRole('heading', { level: 1 })).toContainText('Here are your results, Tess');
      await expect(page.getByTestId('score')).toHaveText('67 out of 100'); // computed locally from the shared module
      await expect(page.getByTestId('stage')).toHaveText('Stage III. Loan-ready');
      const live = page.locator('.save-status');
      await expect(live).toHaveAttribute('role', 'status');
      await expect(live).toHaveAttribute('aria-live', 'polite');
      await expect(live).toContainText(text);
      const retry = page.getByRole('button', { name: 'Try again' });
      await expect(retry).toBeVisible();

      fail = false;
      await retry.click();
      await expect(live).toContainText('Your score and county are saved');
      await expect(retry).toHaveCount(0);
      expect(bodies.length).toBe(2);
      expect(bodies[1]).toBe(bodies[0]); // same body
      // body is exactly {answers, county}: no name, no email, no score
      const parsed = JSON.parse(bodies[0]);
      expect(Object.keys(parsed).sort()).toEqual(['answers', 'county']);
      expect(parsed.county).toBe('palm-beach');
      expect(Object.keys(parsed.answers).sort()).toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);
      expect(bodies[0]).not.toMatch(/fail@example|Tess/);
    });
  }

  test('AC-PWA-6 network failure (route abort): local result and "offline" message with Try again', async ({ page }) => {
    await page.route('**/api/scorecard', (route) => route.abort('internetdisconnected'));
    await toDetails(page, 'allMax');
    await submit(page);
    await expect(page.getByTestId('score')).toHaveText('100 out of 100');
    await expect(page.locator('.save-status')).toContainText("You're offline");
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  });

  test('AC-PWA-6 really offline (context.setOffline): result shows, it saves once back online', async ({ page, context }) => {
    await toDetails(page);
    await context.setOffline(true);
    await submit(page);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Here are your results, Tess');
    await expect(page.getByTestId('score')).toHaveText('67 out of 100');
    await expect(page.locator('.save-status')).toContainText("You're offline");
    await context.setOffline(false);
    // The online event triggers one automatic retry (next test); either path ends in "saved" and no Try again button.
    await expect(page.locator('.save-status')).toContainText('Your score and county are saved');
    await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0);
  });

  test('AC-SC-6.1 the browser coming back online triggers exactly one automatic retry', async ({ page, context }) => {
    let posts = 0;
    page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/scorecard')) posts++; });
    await toDetails(page);
    await context.setOffline(true);
    await submit(page);
    await expect(page.locator('.save-status')).toContainText("You're offline");
    const afterFirst = posts;
    await context.setOffline(false);
    await expect(page.locator('.save-status')).toContainText("You're back online");
    expect(posts).toBe(afterFirst + 1);
  });

  for (const status of [403, 413, 415]) {
    test(`AC-SC-6.3 stub ${status}: result shows with the generic message and NO retry loop`, async ({ page }) => {
      let n = 0;
      await page.route('**/api/scorecard', (route) => { n++; return route.fulfill({ status, contentType: 'application/json', body: '{"error":"stack at /srv/app.js:1"}' }); });
      await toDetails(page);
      await submit(page);
      await expect(page.getByTestId('score')).toHaveText('67 out of 100');
      await expect(page.locator('.save-status')).toContainText('Something went wrong');
      await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0);
      await page.waitForTimeout(800);
      expect(n).toBe(1);
      // AC-SC-6.4: raw server text never reaches the screen
      await expect(page.locator('body')).not.toContainText('/srv/app.js');
    });
  }

  test('AC-SC-6.3 stub 400 invalid: stays on the details step with a friendly message, no results', async ({ page }) => {
    await page.route('**/api/scorecard', (route) => route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'invalid_request', fields: ['county'] }) }));
    await toDetails(page);
    await submit(page);
    await expect(page.getByRole('alert')).toContainText("didn't go through");
    await expect(page.getByTestId('score')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText('invalid_request');
  });

  test('AC-SC-6.1 a 10 s timeout shows the result and a Try again', async ({ page }) => {
    test.setTimeout(45_000);
    await page.route('**/api/scorecard', () => { /* never answers */ });
    await toDetails(page);
    await submit(page);
    await expect(page.getByRole('button', { name: /Saving/ })).toBeVisible();
    await expect(page.getByTestId('score')).toHaveText('67 out of 100', { timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  });

  test('AC-SC-6.2 if the server score differs from the local one, the server score is shown', async ({ page }) => {
    await page.route('**/api/scorecard', (route) => route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 's', score: 71, stage: 'loan-ready', stageLabel: 'III. Loan-ready', recommendedPlan: 'x', topFixes: [2] }) }));
    await toDetails(page);
    await submit(page);
    await expect(page.getByTestId('score')).toHaveText('71 out of 100');
  });
});
