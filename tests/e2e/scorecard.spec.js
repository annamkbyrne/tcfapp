// AC-SC-1..7, AC-FN (through the real handler), AC-HARD-4/10 on the Scorecard. Runs on mobile (390) and desktop (1440).
import { test, expect, ANSWERS, EXPECT, startScorecard, answerByPointer, fillDetails, reachResults } from './fixtures.mjs';

const records = async (request) => (await (await request.get('/__test/records')).json());

test.describe('Scorecard journey', () => {
  test('AC-SC-1 intro: h1, meta line, one primary button, link home, focus on the h1', async ({ page }) => {
    await page.goto('/scorecard');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Are you funding-ready?');
    await expect(page.getByText('Free · 8 questions · 2 minutes')).toBeVisible();
    await expect(page.getByRole('button', { name: /Start my scorecard/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Close' })).toHaveAttribute('href', '/');
    await expect(page).toHaveTitle('Are you funding-ready? · The Fanm Collective');
    // no landing header menu on the Scorecard
    await expect(page.locator('.site-header')).toHaveCount(0);
  });

  test('AC-SC-2 / AC-SC-4 critical journey: landing -> Scorecard -> results (known answers -> known score)', async ({ page, request }) => {
    await page.goto('/');
    await page.getByLabel('Email').first().fill('journey@example.com');
    await page.getByRole('button', { name: /Get my free matches/ }).first().click();
    await expect(page).toHaveURL(/\/scorecard$/);
    await page.getByRole('button', { name: /Start my scorecard/ }).click();

    // Progress is exposed as a progressbar with a value on each question
    for (let q = 1; q <= 8; q++) {
      await expect(page.getByRole('heading', { level: 1 })).toContainText(`Question ${q} of 8`);
      const bar = page.getByRole('progressbar');
      await expect(bar).toHaveAttribute('value', String(q));
      await expect(bar).toHaveAttribute('max', '8');
      await page.locator(`input[name="q${q}"][value="${ANSWERS.mixed[q - 1]}"]`).locator('xpath=ancestor::label').click();
    }
    await expect(page.getByRole('heading', { level: 1 })).toContainText('your results?');
    // hero email carried in memory, no re-typing (WCAG 3.3.7)
    await expect(page.getByLabel('Email')).toHaveValue('journey@example.com');
    await page.getByLabel('First name').fill('Tess');
    await page.getByLabel(/County/).selectOption('broward');
    await page.getByRole('button', { name: /Show my results/ }).click();

    const h1 = page.getByRole('heading', { level: 1 });
    await expect(h1).toContainText('Here are your results, Tess.');
    await expect(h1).toBeFocused();
    await expect(page.getByTestId('score')).toHaveText('67 out of 100');
    await expect(page.getByTestId('stage')).toHaveText('Stage III. Loan-ready');
    await expect(page.getByRole('heading', { name: '3 things to fix first' })).toBeVisible();
    await expect(page.locator('ol.fixes li')).toHaveCount(3);
    await expect(page.getByRole('heading', { name: 'The plan that fits you' })).toBeVisible();
    await expect(page.getByText('Demo: no email is actually sent.').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Retake the scorecard' })).toBeVisible();

    // The Function saw exactly one anonymous record
    const { records: recs, logs } = await records(request);
    // other tests save to the same in-memory store in parallel: judge every record, and find ours by score and county
    for (const [, v] of recs) expect(Object.keys(v).sort()).toEqual(['county', 'createdAt', 'id', 'recommendedPlan', 'schema', 'score', 'stage', 'topFixes']);
    const mine = recs.map(([, v]) => v).filter((v) => v.score === 67 && v.county === 'broward');
    expect(mine.length).toBeGreaterThan(0);
    expect(mine[0]).toMatchObject({ stage: 'loan-ready', topFixes: [6, 8, 3], county: 'broward' });
    expect(JSON.stringify(recs)).not.toMatch(/journey@example|Tess/);
    expect(logs.join(' ')).not.toMatch(/journey@example|Tess|broward|origin/i);
  });

  for (const key of ['allZero', 'allMax', 'tie', 'preferNot']) {
    test(`AC-SC-5 worked example "${key}" shows the right score, stage and fixes`, async ({ page }) => {
      await reachResults(page, key);
      const e = EXPECT[key];
      await expect(page.getByTestId('score')).toHaveText(`${e.score} out of 100`);
      await expect(page.getByTestId('stage')).toHaveText(`Stage ${e.stage}`);
      if (e.fixes.length === 0) {
        await expect(page.locator('ol.fixes')).toHaveCount(0);
        await expect(page.getByText('You scored full points on every question.')).toBeVisible();
      } else {
        await expect(page.locator('ol.fixes li')).toHaveCount(e.fixes.length);
      }
    });
  }

  test('AC-SC-5 the fix lines follow the tie order for all-zero (Q2, Q3, Q1)', async ({ page }) => {
    await reachResults(page, 'allZero');
    await expect(page.locator('ol.fixes li')).toHaveCount(3); // wait for the list: allTextContents() does not wait, and returned [] under load
    const items = await page.locator('ol.fixes li').allTextContents();
    expect(items[0]).toMatch(/Open a business account/);
    expect(items[1]).toMatch(/books current/);
    expect(items[2]).toMatch(/Register your business/);
    // ruling B3: no "first thing lenders check"
    expect(items[0]).not.toMatch(/first thing/i);
  });

  test('AC-SC-2.4/2.5 Back keeps the earlier answer; changing it re-advances', async ({ page }) => {
    await startScorecard(page);
    await page.locator('input[name="q1"][value="sole-ein"]').locator('xpath=ancestor::label').click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 2 of 8');
    await page.getByRole('button', { name: /Back/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 1 of 8');
    await expect(page.locator('input[name="q1"][value="sole-ein"]')).toBeChecked();
    await page.locator('input[name="q1"][value="llc-ein"]').locator('xpath=ancestor::label').click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 2 of 8');
    // Q1 offers Back to the intro through the Close link, never silently
    await page.getByRole('button', { name: /Back/ }).click();
    await expect(page.getByRole('button', { name: /Back/ })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Close' })).toBeVisible();
  });


  test('AC-SC-2.2 a pointer tap auto-advances ONCE after about 250 ms, however many taps (ruling)', async ({ page }) => {
    await startScorecard(page);
    const label = page.locator('input[name="q1"][value="sole-ein"]').locator('xpath=ancestor::label');
    await label.dblclick();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 2 of 8');
    await page.waitForTimeout(800);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 2 of 8'); // not 3
    await expect(page.locator('input[name="q2"]:checked')).toHaveCount(0);
  });

  test('AC-SC-2.2 timing: the advance happens after the 250 ms pause, and at once under reduced motion', async ({ browser, baseURL }) => {
    const measure = async (reducedMotion) => {
      const ctx = await browser.newContext({ baseURL, serviceWorkers: 'block', reducedMotion });
      const page = await ctx.newPage();
      await startScorecard(page);
      await page.evaluate(() => {
        const h1 = () => document.querySelector('h1');
        document.addEventListener('click', () => { window.__t0 = performance.now(); }, true);
        new MutationObserver(() => { if (/Question 2/.test(h1()?.textContent || '') && !window.__t1) window.__t1 = performance.now(); }).observe(document.body, { subtree: true, childList: true, characterData: true });
      });
      await page.locator('input[name="q1"][value="llc-ein"]').locator('xpath=ancestor::label').click();
      await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 2 of 8');
      const ms = await page.evaluate(() => window.__t1 - window.__t0);
      await ctx.close();
      return ms;
    };
    const normal = await measure('no-preference');
    const reduced = await measure('reduce');
    expect(normal, `normal advance ${normal}ms`).toBeGreaterThanOrEqual(200);
    expect(normal).toBeLessThanOrEqual(600);
    expect(reduced, `reduced-motion advance ${reduced}ms`).toBeLessThan(150);
  });


  test('AC-SC-2.2 a real touch tap on an answer advances once (touch emulation)', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, serviceWorkers: 'block', hasTouch: true, isMobile: true, viewport: { width: 390, height: 780 } });
    const page = await ctx.newPage();
    await startScorecard(page);
    await page.locator('input[name="q1"][value="sole-ein"]').locator('xpath=ancestor::label').tap();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 2 of 8');
    await page.waitForTimeout(600);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 2 of 8');
    await ctx.close();
  });

  test('AC-SC-2.7 answers and order are exactly PRD Decision 13 (counts per question, Q8 has Prefer not to say last)', async ({ page }) => {
    await startScorecard(page);
    const expected = [4, 3, 4, 3, 4, 4, 4, 5];
    for (let q = 1; q <= 8; q++) {
      await expect(page.locator(`input[name="q${q}"]`)).toHaveCount(expected[q - 1]);
      if (q === 8) await expect(page.locator('label.answer').last()).toHaveText('Prefer not to say');
      await page.locator(`input[name="q${q}"]`).first().locator('xpath=ancestor::label').click();
    }
  });

  test('AC-SC-2.8 / AC-HARD-4 no race or ethnicity question or field anywhere in the Scorecard', async ({ page }) => {
    await startScorecard(page);
    let text = '';
    for (let q = 1; q <= 8; q++) {
      text += await page.locator('main').innerText();
      await page.locator(`input[name="q${q}"]`).first().locator('xpath=ancestor::label').click();
    }
    text += await page.locator('main').innerText();
    expect(text).not.toMatch(/\b(race|racial|ethnic\w*|black|african|hispanic|latina|white)\b/i);
  });

  test('AC-SC-3 email step: disabled until valid, linked error text, county options, no other field', async ({ page }) => {
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.mixed);
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    const submit = page.getByRole('button', { name: /Show my results/ });
    await expect(submit).toHaveAttribute('aria-disabled', 'true');
    // reason is text, not colour: the helper line names the missing fields
    await expect(page.getByText('Add your first name and a valid email to see your results.')).toBeVisible();
    await expect(submit).toHaveAccessibleDescription(/Add your first name and a valid email/);

    // no @
    await page.getByLabel('First name').fill('Tess');
    await page.getByLabel('Email').fill('tess.example.com');
    await page.getByLabel('Email').blur();
    const err = page.locator('#sc-email-err');
    await expect(err).toBeVisible();
    await expect(page.getByLabel('Email')).toHaveAttribute('aria-describedby', 'sc-email-err');
    await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true');
    await expect(submit).toHaveAttribute('aria-disabled', 'true');
    await submit.click({ force: true }); // aria-disabled (not disabled): pressing must not submit
    await expect(page.getByRole('heading', { level: 1 })).toContainText('your results?');

    // exactly the 4 county choices (plus the placeholder), and only three fields
    const options = await page.getByLabel(/County/).locator('option').allTextContents();
    expect(options).toEqual(['Choose a county', 'Miami-Dade', 'Broward', 'Palm Beach', 'Somewhere else']);
    await expect(page.locator('main input:not([type=radio]), main select, main textarea')).toHaveCount(3);

    // valid
    await page.getByLabel('Email').fill('tess@example.com');
    await expect(submit).toHaveAttribute('aria-disabled', 'false');
    // the privacy line: name and email stay on the device (AC-SC-3.1, AC-HARD-10)
    await expect(page.getByText(/stay on this device/)).toBeVisible();
    await expect(page.getByText(/Demo: no email is actually sent/)).toBeVisible();
  });

  test('AC-SC-3 empty name and empty email show named errors and focus the first bad field', async ({ page }) => {
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.mixed);
    await page.getByRole('button', { name: /Show my results/ }).click({ force: true });
    await expect(page.locator('#sc-name-err')).toBeVisible();
    await expect(page.locator('#sc-email-err')).toBeVisible();
    await expect(page.getByLabel('First name')).toBeFocused();
    await expect(page.getByRole('status').filter({ hasText: /problem/ })).toHaveText(/Check the 2 problems/);
  });

  test('AC-SC-3.1 county is optional: default selection still saves (county null)', async ({ page, request }) => {
    await reachResults(page, 'allMax', { county: '' });
    await expect(page.getByTestId('score')).toHaveText('100 out of 100');
    // other tests save to the same in-memory store in parallel, so look for the record by what is unique to this one: county null
    await expect.poll(async () => (await records(request)).records.map(([, v]) => v).filter((v) => v.score === 100 && v.county === null).length).toBeGreaterThan(0);
  });

  test('AC-SC-4.7 Retake clears the answers and returns to the intro heading', async ({ page }) => {
    await reachResults(page, 'mixed');
    await expect(page.getByTestId('score')).toBeVisible();
    await page.getByRole('button', { name: 'Retake the scorecard' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Are you funding-ready?');
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await page.getByRole('button', { name: /Start my scorecard/ }).click();
    await expect(page.locator('input[name="q1"]:checked')).toHaveCount(0);
  });

  test('AC-SC-4.5 results: one primary action, "Get my free matches", opens the demo dialog (no fake matches)', async ({ page, watch }) => {
    await reachResults(page, 'mixed');
    const before = watch.requests.length;
    await page.getByRole('button', { name: /Get my free matches/ }).click();
    await expect(page.getByTestId('demo-dialog')).toBeVisible();
    expect(watch.requests.slice(before).filter((r) => !/\/assets\//.test(r.url))).toEqual([]);
  });

  test('AC-SC-6.5 reload mid-quiz restarts at the intro', async ({ page }) => {
    await startScorecard(page);
    await page.locator('input[name="q1"]').first().locator('xpath=ancestor::label').click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 2 of 8');
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Are you funding-ready?');
  });

  test('AC-A11Y-12 document title updates on each step', async ({ page }) => {
    await startScorecard(page);
    await expect(page).toHaveTitle('Question 1 of 8 · The Fanm Collective');
    await page.locator('input[name="q1"]').first().locator('xpath=ancestor::label').click();
    await expect(page).toHaveTitle('Question 2 of 8 · The Fanm Collective');
    await page.goto('/');
    await expect(page).toHaveTitle('The Fanm Collective');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});
