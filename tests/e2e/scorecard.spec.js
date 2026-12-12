// v1.1 Scorecard: AC-SC11-0..7, AC-SC-2/5 (kept), AC-MATCH-2/3, AC-PRIV-1, AC-FN over the wire. Mobile (390) and desktop (1440).
// Retired with the feature (not skipped): the intro screen (AC-SC-1), the name and email step (AC-SC-3), "Get my free matches" (AC-SC-4.5),
// the save banner and Try again (AC-SC-6.1/6.2, see failures.spec.js for what replaced them).
import { test, expect, ANSWERS, EXPECT, COUNTY, h1, expectedMatch, startScorecard, answerByPointer, chooseCounty, reachResults, stubSave } from './fixtures.mjs';

const records = async (request) => (await (await request.get('/__test/records')).json());

test.describe('AC-SC11-0 opening on Question 1', () => {
  test('AC-SC11-0 /scorecard opens on Question 1 with the three notice lines, no intro screen, Close goes home', async ({ page }) => {
    await page.goto('/scorecard');
    await expect(h1(page)).toContainText('Question 1 of 9');
    await expect(page.getByRole('button', { name: /Start my scorecard/ })).toHaveCount(0);
    const notices = page.locator('.sc-notices li');
    await expect(notices).toHaveCount(3);
    const t = (await notices.allInnerTexts()).join(' | ');
    expect(t).toMatch(/Tap an answer and you move on/i);
    expect(t).toMatch(/may save your score, stage, plan, fixes and county/i);
    expect(t).toMatch(/don.t ask for your name or email/i);
    expect(t).toMatch(/guide, not a decision about funding/i);
    await expect(page.getByRole('link', { name: 'Close' })).toHaveAttribute('href', '/');
    await expect(page.getByRole('button', { name: /^Back/ })).toHaveCount(0); // AC-SC-2.5: Back hidden on Question 1
    await expect(page.locator('.site-header')).toHaveCount(0);
  });

  test('AC-SC11-0 from the landing, "Get my free score" opens Question 1 and focus is on its heading', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Get my free score' }).first().click();
    await expect(page).toHaveURL(/\/scorecard$/);
    await expect(h1(page)).toContainText('Question 1 of 9');
    await expect(h1(page)).toBeFocused();
  });

  test('AC-SC11-0 the landing says the length truthfully (9 quick questions), never "8"', async ({ page }) => {
    await page.goto('/');
    const text = await page.locator('main').innerText();
    expect(text).toMatch(/9 quick questions|Nine quick questions/i);
    expect(text).not.toMatch(/\b(8|eight) (quick )?questions/i);
  });

  test('AC-SC-2.1 / AC-SC11-1.4 progress reads "Question N of 9" on every screen, never "of 8"', async ({ page }) => {
    await startScorecard(page);
    for (let q = 1; q <= 9; q++) {
      await expect(h1(page)).toContainText(`Question ${q} of 9`);
      await expect(page.locator('progress.meter')).toHaveAttribute('max', '9');
      await expect(page.locator('progress.meter')).toHaveAttribute('aria-valuetext', `Question ${q} of 9`);
      await expect(page.locator('main')).not.toContainText(/of 8\b/);
      await expect(page).toHaveTitle(/Funding-Ready Scorecard/);
      if (q < 9) await page.locator(`input[name="q${q}"]`).first().locator('xpath=ancestor::label').click();
    }
  });
});

test.describe('AC-SC11-1 Question 9, the county', () => {
  async function toQ9(page, key = 'mixed') {
    await startScorecard(page);
    await answerByPointer(page, ANSWERS[key]);
    await expect(h1(page)).toContainText('Question 9 of 9');
  }

  test('AC-SC11-1.1 heading, the "does not change your score" line, five radio choices with visible labels and 44 px targets', async ({ page }) => {
    await toQ9(page);
    await expect(h1(page)).toContainText('Last one. Where is your business?');
    await expect(h1(page)).toBeFocused();
    await expect(page.locator('fieldset')).toContainText(/doesn.t change your score/i);
    const radios = page.locator('input[name="q9"]');
    expect(await radios.evaluateAll((els) => els.map((e) => e.value))).toEqual(['miami-dade', 'broward', 'palm-beach', 'other', 'rather-not']);
    const labels = await page.locator('label.answer').allInnerTexts();
    expect(labels.map((l) => l.replace(/\s*✓\s*$/, '').trim())).toEqual(['Miami-Dade', 'Broward', 'Palm Beach', 'Somewhere else in Florida', "I'd rather not say"]);
    for (const box of await page.locator('label.answer').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.width, r.height]; }))) {
      expect(box[0]).toBeGreaterThanOrEqual(44);
      expect(box[1]).toBeGreaterThanOrEqual(44);
    }
    await expect(page.getByRole('group', { name: /Where is your business/ })).toBeVisible(); // fieldset + legend
    await expect(page.locator('fieldset')).not.toContainText(/race|ethnic/i);
    // the privacy line is at the point of collection (AC-PRIV-1.2)
    await expect(page.locator('main')).toContainText(/may save your score, stage, plan, fixes and county for 12 months/i);
  });

  test('AC-SC11-1.2 a pointer tap on a county shows the results once, after the same 250 ms pause (at once under reduced motion)', async ({ browser, baseURL }) => {
    const measure = async (reducedMotion) => {
      const ctx = await browser.newContext({ baseURL, serviceWorkers: 'block', reducedMotion });
      const page = await ctx.newPage();
      await toQ9(page);
      await page.evaluate(() => {
        document.addEventListener('click', () => { window.__t0 = performance.now(); }, true);
        new MutationObserver(() => { if (document.querySelector('[data-testid=score]') && !window.__t1) window.__t1 = performance.now(); }).observe(document.body, { subtree: true, childList: true });
      });
      await page.locator('input[name="q9"][value="broward"]').locator('xpath=ancestor::label').click();
      await expect(page.getByTestId('score'), 'results appear after one tap on a county').toBeVisible({ timeout: 3000 });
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

  test('AC-SC11-1.2 keyboard: arrows and Space choose without advancing; Enter or the Next button advances', async ({ page }) => {
    await toQ9(page);
    const first = page.locator('input[name="q9"]').first();
    await first.focus();
    await page.keyboard.press('Space');
    await expect(first).toBeChecked();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('input[name="q9"][value="broward"]')).toBeChecked();
    await page.waitForTimeout(700); // longer than the 250 ms pointer pause
    await expect(page.getByTestId('score')).toHaveCount(0);
    await expect(h1(page)).toContainText('Question 9 of 9');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('score')).toBeVisible();
    await expect(h1(page)).toBeFocused();
  });

  test('AC-SC11-1.2 Back returns to question 8 with her answer kept', async ({ page }) => {
    await toQ9(page);
    await page.getByRole('button', { name: /^Back/ }).click();
    await expect(h1(page)).toContainText('Question 8 of 9');
    await expect(page.locator('input[name="q8"][value="prefer-not"]')).toBeChecked();
  });

  test('AC-SC11-1.3 Next with nothing chosen says so next to the group, announced, focus to the first choice', async ({ page }) => {
    await toQ9(page);
    await page.getByRole('button', { name: /Show my results/ }).click({ force: true }); // aria-disabled until a choice is made
    const err = page.locator('#q-err');
    await expect(err).toContainText(/Choose an answer to continue/);
    await expect(page.locator('fieldset')).toHaveAttribute('aria-describedby', 'q-err');
    await expect(page.locator('input[name="q9"]').first()).toBeFocused();
    await expect(page.getByTestId('score')).toHaveCount(0);
  });

  test('AC-SC11-1.5 the county changes nothing in the score, stage or fixes (same eight answers, five counties)', async ({ page }) => {
    const seen = [];
    for (const county of Object.keys(COUNTY)) {
      await reachResults(page, 'tie', county);
      const fixes = await page.locator('ol.next-steps li').allInnerTexts();
      seen.push(JSON.stringify([await page.getByTestId('score').innerText(), ((await page.getByTestId('stage').textContent()) || '').split(' · ')[0], fixes]));
    }
    expect(new Set(seen).size, `five counties, ${new Set(seen).size} different outcomes: ${seen.join(' / ')}`).toBe(1);
    expect(seen[0]).toContain('"63"');
    expect(seen[0]).toContain('III. Loan-ready');
  });
});

test.describe('AC-SC11-1 / AC-SC11-2 what is sent', () => {
  for (const [id, c] of Object.entries(COUNTY)) {
    test(`AC-SC11-1.1 county "${id}": the request body has ${c.api ? `county ${c.api}` : 'no county key'}, and exactly the keys answers and county`, async ({ page, watch }) => {
      await reachResults(page, 'mixed', id);
      await expect.poll(() => watch.requests.filter((r) => r.method === 'POST').length).toBe(1);
      const post = watch.requests.find((r) => r.method === 'POST');
      expect(new URL(post.url).pathname).toBe('/api/scorecard');
      const body = JSON.parse(post.body);
      if (c.api) {
        expect(Object.keys(body).sort()).toEqual(['answers', 'county']);
        expect(body.county).toBe(c.api);
      } else {
        expect(Object.keys(body)).toEqual(['answers']); // "I'd rather not say" sends no county at all
        expect('county' in body).toBe(false);
      }
      expect(Object.keys(body.answers).sort()).toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);
    });
  }

  test('AC-SC11-2.1/2.2 no text, email or tel input, no name or email field, on any step or on the results', async ({ page }) => {
    const bad = `input[type=text], input[type=email], input[type=tel], input[type=password], input[type=search], textarea, input[name*=name i], input[name*=email i], input[autocomplete*=email], input[autocomplete*=name]`;
    await startScorecard(page);
    for (let q = 1; q <= 8; q++) {
      await expect(page.locator(bad), `question ${q}`).toHaveCount(0);
      await page.locator(`input[name="q${q}"]`).first().locator('xpath=ancestor::label').click();
    }
    await expect(page.locator(bad), 'question 9').toHaveCount(0);
    await expect(page.locator('input:not([type=radio])')).toHaveCount(0);
    await chooseCounty(page, 'broward');
    await expect(page.locator(bad), 'results').toHaveCount(0);
    await expect(page.getByRole('button', { name: /Try again/ })).toHaveCount(0);
    for (const path of ['/', '/resources', '/partners']) {
      await page.goto(path);
      await expect(page.locator('input[type=email], input[autocomplete*=email], input[autocomplete*=name], input[type=text], input[type=tel]'), path).toHaveCount(0);
    }
  });

  test('AC-A11Y-12 document title is the Scorecard title on every step and back on the landing title after leaving', async ({ page }) => {
    await startScorecard(page);
    await expect(page).toHaveTitle('Funding-Ready Scorecard · The Fanm Collective');
    await page.locator('input[name="q1"]').first().locator('xpath=ancestor::label').click();
    await expect(page).toHaveTitle('Funding-Ready Scorecard · The Fanm Collective');
    await page.goto('/');
    await expect(page).toHaveTitle('The Fanm Collective');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});

test.describe('questions 1 to 8 (kept)', () => {
  test('AC-SC-2.4 Back keeps the earlier answer; changing it re-advances', async ({ page }) => {
    await startScorecard(page);
    await page.locator('input[name="q1"][value="sole-ein"]').locator('xpath=ancestor::label').click();
    await expect(h1(page)).toContainText('Question 2 of 9');
    await page.getByRole('button', { name: /^Back/ }).click();
    await expect(h1(page)).toContainText('Question 1 of 9');
    await expect(page.locator('input[name="q1"][value="sole-ein"]')).toBeChecked();
    await page.locator('input[name="q1"][value="llc-ein"]').locator('xpath=ancestor::label').click();
    await expect(h1(page)).toContainText('Question 2 of 9');
  });

  test('AC-SC-2.2 a pointer tap auto-advances ONCE, however many taps', async ({ page }) => {
    await startScorecard(page);
    await page.locator('input[name="q1"][value="sole-ein"]').locator('xpath=ancestor::label').dblclick();
    await expect(h1(page)).toContainText('Question 2 of 9');
    await page.waitForTimeout(800);
    await expect(h1(page)).toContainText('Question 2 of 9'); // not 3
    await expect(page.locator('input[name="q2"]:checked')).toHaveCount(0);
  });

  test('AC-SC-2.2 timing: the advance waits about 250 ms, and is immediate under reduced motion', async ({ browser, baseURL }) => {
    const measure = async (reducedMotion) => {
      const ctx = await browser.newContext({ baseURL, serviceWorkers: 'block', reducedMotion });
      const page = await ctx.newPage();
      await startScorecard(page);
      await page.evaluate(() => {
        document.addEventListener('click', () => { window.__t0 = performance.now(); }, true);
        new MutationObserver(() => { if (/Question 2/.test(document.querySelector('h1')?.textContent || '') && !window.__t1) window.__t1 = performance.now(); }).observe(document.body, { subtree: true, childList: true, characterData: true });
      });
      await page.locator('input[name="q1"][value="llc-ein"]').locator('xpath=ancestor::label').click();
      await expect(h1(page)).toContainText('Question 2 of 9');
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

  test('AC-SC-2.2 a real touch tap advances once (touch emulation)', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, serviceWorkers: 'block', hasTouch: true, isMobile: true, viewport: { width: 390, height: 780 } });
    const page = await ctx.newPage();
    await startScorecard(page);
    await page.locator('input[name="q1"][value="sole-ein"]').locator('xpath=ancestor::label').tap();
    await expect(h1(page)).toContainText('Question 2 of 9');
    await page.waitForTimeout(600);
    await expect(h1(page)).toContainText('Question 2 of 9');
    await ctx.close();
  });

  test('AC-SC-2.7 answer counts per question are unchanged (Q8 ends with Prefer not to say)', async ({ page }) => {
    await startScorecard(page);
    const expected = [4, 3, 4, 3, 4, 4, 4, 5];
    for (let q = 1; q <= 8; q++) {
      await expect(page.locator(`input[name="q${q}"]`)).toHaveCount(expected[q - 1]);
      if (q === 8) await expect(page.locator('label.answer').last()).toContainText('Prefer not to say');
      await page.locator(`input[name="q${q}"]`).first().locator('xpath=ancestor::label').click();
    }
  });

  test('AC-SC-2.8 / AC-HARD-4 no race or ethnicity question or field anywhere in the Scorecard, including the county step', async ({ page }) => {
    await startScorecard(page);
    let text = '';
    for (let q = 1; q <= 9; q++) {
      text += await page.locator('main').innerText();
      if (q < 9) await page.locator(`input[name="q${q}"]`).first().locator('xpath=ancestor::label').click();
    }
    expect(text).not.toMatch(/\b(race|racial|ethnic\w*|black|african|hispanic|latina|white)\b/i);
  });
});

test.describe('results', () => {
  for (const key of ['allZero', 'allMax', 'tie', 'preferNot', 'mixed']) {
    test(`AC-SC-5 / AC-SC11-3.1 worked example "${key}": score ${EXPECT[key].score}, ${EXPECT[key].stage}, the right fixes in order`, async ({ page }) => {
      await reachResults(page, key, 'broward');
      const e = EXPECT[key];
      await expect(h1(page)).toHaveText(`You're at ${e.score} out of 100.`);
      await expect(page.getByTestId('score')).toHaveText(String(e.score));
      await expect(page.getByTestId('stage')).toHaveText(`${e.stage} · Broward`);
      if (e.fixes.length) {
        await expect(page.locator('ol.next-steps li')).toHaveCount(e.fixes.length); // wait for the list before reading it
        const items = await page.locator('ol.next-steps li').allInnerTexts();
        const fixText = { 1: /Register your business/, 2: /Open a business account/, 3: /books current/, 4: /business return/, 6: /Write down the amount/, 7: /one-page plan/, 8: /Check your score/ };
        e.fixes.forEach((q, i) => expect(items[i], `fix ${i + 1} should be question ${q}`).toMatch(fixText[q]));
      } else {
        await expect(page.locator('ol.next-steps')).toHaveCount(0);
        await expect(page.locator('#r-fixes').locator('xpath=..')).toContainText(/Nothing to fix right now/);
      }
    });
  }

  test('AC-SC11-3 the results come in the agreed order, with one primary button inside the first screen at 390 x 844', async ({ page, isMobile }) => {
    await reachResults(page, 'mixed', 'broward');
    const order = await page.evaluate(() => {
      const pos = (el) => (el ? el.getBoundingClientRect().top + scrollY : Infinity);
      return {
        score: pos(document.querySelector('#r-h')),
        stage: pos(document.querySelector('[data-testid=stage]')),
        guide: pos([...document.querySelectorAll('.score-card p')].find((p) => /guide, not a decision/i.test(p.textContent))),
        button: pos(document.querySelector('a.btn-primary[href^="/resources"]')),
        fixes: pos(document.querySelector('#r-fixes')),
        programs: pos(document.querySelector('#r-programs')),
        plan: pos(document.querySelector('#r-plan')),
        retake: pos([...document.querySelectorAll('button')].find((b) => /Retake the scorecard/.test(b.textContent))),
      };
    });
    const keys = Object.keys(order);
    for (let i = 1; i < keys.length; i++) expect(order[keys[i]], `${keys[i]} must come after ${keys[i - 1]}: ${JSON.stringify(order)}`).toBeGreaterThan(order[keys[i - 1]]);
    await expect(page.locator('main .btn-primary')).toHaveCount(1); // one primary button, no second one
    await expect(page.getByRole('button', { name: /Get my free matches/ })).toHaveCount(0);
    await expect(page.getByTestId('demo-dialog')).toBeHidden();
    await expect(page.locator('main')).not.toContainText(/Demo: no email is actually sent/);
    await expect(page.locator('main')).not.toContainText(/\bsaving\b|\bsaved\b|\boffline\b/i);
    if (isMobile) {
      const box = await page.locator('a.btn-primary[href^="/resources"]').boundingBox();
      expect(box.y + box.height, 'the primary button is inside the first 844 px screen').toBeLessThanOrEqual(844);
    }
  });

  for (const [id, c] of Object.entries(COUNTY)) {
    test(`AC-SC11-3.2 / AC-MATCH-3 county "${id}": the button goes to ${c.link ? `/resources?stage=loan-ready&county=${c.link}` : '/resources?stage=loan-ready (no county)'}`, async ({ page }) => {
      await reachResults(page, 'mixed', id);
      const btn = page.locator('main a.btn-primary');
      await expect(btn).toHaveCount(1);
      const href = await btn.getAttribute('href');
      expect(href.startsWith('/resources?')).toBe(true);
      const q = new URLSearchParams(href.split('?')[1]);
      expect(q.get('stage')).toBe('loan-ready');
      if (c.link) expect(q.get('county')).toBe(c.link); else expect(q.has('county'), 'county omitted').toBe(false);
      expect([...q.keys()].sort()).toEqual(c.link ? ['county', 'stage'] : ['stage']);
      await expect(btn).toContainText(c.link ? `See programs in ${c.label}` : 'See all programs');
      // the sentence only claims a county she chose, and never "somewhere else" as a county line for rather-not
      const stage = (await page.getByTestId('stage').textContent()) || '';
      if (id === 'rather-not') expect(stage).toBe('III. Loan-ready');
      else expect(stage).toBe(`III. Loan-ready · ${c.label}`);
      // the button never promises (AC-SC11-3.2)
      expect(await btn.innerText()).not.toMatch(/qualif|eligible|match|approved|funded|guarantee/i);
    });
  }

  test('AC-SC11-3.2 following the button lands on /resources with the filters already applied and focus on the h1', async ({ page }) => {
    await reachResults(page, 'mixed', 'broward');
    await page.locator('main a.btn-primary').click();
    const u = new URL(page.url());
    expect(u.pathname).toBe('/resources');
    expect(Object.fromEntries(u.searchParams)).toEqual({ stage: 'loan-ready', county: 'broward' });
    await expect(h1(page)).toBeFocused();
    await expect(page).toHaveTitle('Verified programs · The Fanm Collective');
  });

  for (const [stage, key, county] of [['loan-ready', 'mixed', 'broward'], ['idea', 'allZero', 'miami-dade'], ['scale', 'allMax', 'palm-beach'], ['loan-ready', 'mixed', 'other']]) {
    test(`AC-MATCH-2 "Programs to look at next" equals the matching rule on the real file (${stage}, ${county})`, async ({ page }) => {
      await reachResults(page, key, county);
      const want = expectedMatch(stage, county).map((r) => r.name);
      const section = page.locator('#r-programs').locator('xpath=..');
      await expect(section.getByRole('heading', { level: 2 })).toHaveText('Programs to look at next');
      await expect(section.locator('[data-testid=program-card]')).toHaveCount(want.length);
      expect(await section.locator('[data-testid=program-card] h3').allTextContents()).toEqual(want);
      await expect(section).toContainText(/places to look\. Whether they say yes is up to them/i);
      for (const card of await section.locator('[data-testid=program-card]').all()) {
        const link = card.locator('a[href^="https://"]');
        await expect(link).toHaveCount(1);
        await expect(link).toHaveAttribute('target', '_blank');
        await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        await expect(link).toHaveAccessibleName(/Go to .+'s official site.*new tab/i);
        await expect(card).toContainText(/Checked [A-Z][a-z]+ \d{1,2}, 20\d\d/);
        await expect(card).toContainText(/Fits Stage|Across Florida|Nationwide|Broward|Miami-Dade|Palm Beach/);
        await expect(card).not.toContainText(/SAMPLE/);
      }
    });
  }

  test('AC-MATCH-1.4 on the real file a loan-ready founder in Broward leads with a loan-group program', async ({ page }) => {
    const first = expectedMatch('loan-ready', 'broward')[0];
    expect(['loan', 'microloan']).toContain(first.type);
    await reachResults(page, 'mixed', 'broward');
    await expect(page.locator('#r-programs').locator('xpath=..').locator('[data-testid=program-card] h3').first()).toHaveText(first.name);
  });

  test('AC-SC11-4 the results never promise, for the all-max (100) and all-zero (0) scores', async ({ page }) => {
    const banned = /you qualify|you.re eligible|you are eligible|you.ll be funded|you will be funded|you.re approved|you are approved|matched with|\bmatched\b|\bapproved\b|\d+ ?% (match|chance)|probability|guaranteed/i;
    for (const key of ['allMax', 'allZero']) {
      await reachResults(page, key, 'broward');
      const text = await page.locator('main').innerText();
      for (const s of text.split(/(?<=[.!?])\s+|\n+/).filter((x) => banned.test(x))) expect(s, `${key}: a promise word that is not a denial`).toMatch(/\b(not|no|never|doesn.t|don.t|isn.t)\b/i);
      await expect(h1(page)).not.toContainText(/qualif|eligible|funded|approved/i);
      await expect(page.locator('#r-programs')).not.toContainText(banned);
    }
  });

  test('AC-SC11-5 Retake clears answers and county, returns to Question 1 with focus on its heading, with no confirm dialog', async ({ page }) => {
    await reachResults(page, 'mixed', 'broward');
    await page.getByRole('button', { name: 'Retake the scorecard' }).click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(h1(page)).toContainText('Question 1 of 9');
    await expect(h1(page)).toBeFocused();
    await expect(page.locator('input[name="q1"]:checked')).toHaveCount(0);
    await answerByPointer(page, ANSWERS.allZero);
    await expect(page.locator('input[name="q9"]:checked')).toHaveCount(0); // the county was cleared too
  });

  test('AC-SC11-6 a score from 75 to 89 does not say "Funded"; stage ids and the Path words agree', async ({ page }) => {
    const answers = [...ANSWERS.allMax.slice(0, 7), 'dont-know']; // 21 of 24 -> 88
    await startScorecard(page);
    await answerByPointer(page, answers);
    await chooseCounty(page, 'broward');
    await expect(page.getByTestId('score')).toHaveText('88');
    const stage = (await page.getByTestId('stage').textContent()) || '';
    expect(stage).not.toMatch(/funded/i);
    expect(stage).toContain('IV. Ready to apply');
    expect(await page.locator('main').textContent()).not.toMatch(/IV\. Funded/);
    await page.goto('/');
    await expect(page.locator('#path')).toContainText('Ready to apply');
    await expect(page.locator('#path')).not.toContainText(/IV\. Funded/);
  });

  test('AC-SC11-3 focus moves to the results h1 and a polite status says the results are ready; nothing else about saving', async ({ page }) => {
    await reachResults(page, 'mixed', 'broward');
    await expect(h1(page)).toBeFocused();
    const status = page.locator('[role=status][aria-live=polite]').filter({ hasText: /\w/ });
    await expect(status).toHaveText('Your results are ready.');
  });
});

test.describe('the stored record and the wire (AC-FN, through the real handler)', () => {
  test('AC-SC11-2.3 / AC-FN-9 the critical journey stores exactly the minimal record: score, stage, county, no name or email', async ({ page, request }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Get my free score' }).first().click();
    await answerByPointer(page, ANSWERS.mixed);
    await chooseCounty(page, 'palm-beach');
    // The in-memory store is shared by every test in the run, so look for this journey's record (a unique county + answers shape).
    const before = (await records(request)).records.length;
    await expect.poll(async () => (await records(request)).records.length).toBeGreaterThan(before - 1);
    const rec = (await records(request)).records.map((r) => r[1]).reverse().find((r) => r.county === 'palm-beach' && r.score === 67);
    expect(rec, 'a stored record for this journey').toBeTruthy();
    expect(Object.keys(rec).sort()).toEqual(['county', 'createdAt', 'id', 'recommendedPlan', 'schema', 'score', 'stage', 'topFixes']);
    expect(rec).toMatchObject({ score: 67, stage: 'loan-ready', county: 'palm-beach', topFixes: [6, 8, 3] });
    expect(JSON.stringify(rec)).not.toMatch(/@|name|email/i);
  });

  test('AC-SC11-7.3 if the server score differs from the local one, the server values replace the displayed ones without a message', async ({ page }) => {
    await stubSave(page, (route) => route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 's', score: 71, stage: 'loan-ready', stageLabel: 'III. Loan-ready', recommendedPlan: 'x', topFixes: [2] }) }));
    await reachResults(page, 'mixed', 'broward');
    await expect(page.getByTestId('score')).toHaveText('71');
    await expect(h1(page)).toHaveText("You're at 71 out of 100.");
    await expect(page.locator('main')).not.toContainText(/updated|changed|differ/i);
  });
});
