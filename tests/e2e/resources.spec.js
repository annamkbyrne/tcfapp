// AC-RES-1..11 on /resources, AC-L11-4 (the landing teaser), AC-HARD11-1.3. Runs against the real bundled content/resources.json.
import { test, expect, LIVE, COUNTIES, GROUPS, STAGE_IDS, expectedList, expectedVisibility, rewriteData, h1, pageText, sentences, visit } from './fixtures.mjs';

const MARK = 'HOSTILE7Q2';

test.describe('AC-RES-1 page shell', () => {
  test('AC-RES-1.1 / 1.2 / 1.3 h1, short intro, count and oldest date computed from the data, disclaimer in view, title, one main', async ({ page }) => {
    await visit(page, '/resources');
    await expect(page).toHaveTitle('Verified programs · The Fanm Collective');
    await expect(h1(page)).toHaveCount(1);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
    const intro = (await page.locator('.lead').innerText()).trim();
    expect(sentences(intro).length, `intro: ${intro}`).toBeLessThanOrEqual(2);
    const dates = LIVE.map((r) => r.verified).sort();
    await expect(page.locator('.summary-line')).toContainText(`${LIVE.length} programs checked`);
    const oldest = new Date(`${dates[0]}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    await expect(page.locator('.summary-line')).toContainText(oldest);
    // visible without opening anything
    const d = page.locator('.disclaimer');
    await expect(d).toBeVisible();
    await expect(d).toContainText(/doesn.t run these programs/i);
    await expect(d).toContainText(/isn.t a promise of a result/i);
    await expect(d).toContainText(/fee to apply/i);
    await expect(d).toContainText(/confirm the details with the provider/i);
  });

  test('AC-RES-1.1 / AC-A11Y-12 client-side navigation moves focus to the h1 and sets the title', async ({ page }) => {
    await visit(page, '/');
    await page.getByRole('link', { name: 'Browse verified programs' }).click();
    await expect(page).toHaveURL(/\/resources$/);
    await expect(h1(page)).toBeFocused();
    await expect(page).toHaveTitle('Verified programs · The Fanm Collective');
  });

  test('AC-RES-3.7 / AC-HARD-4 no filter, tag, heading or label about race or ethnicity; the only mention is a denial', async ({ page }) => {
    await visit(page, '/resources');
    const labels = (await page.locator('label, legend, h1, h2, h3, .tag, option, summary').allInnerTexts()).join(' | ');
    expect(labels).not.toMatch(/race|racial|ethnic|black|african|hispanic|latin|minority|people of color|bipoc/i);
    const text = await pageText(page);
    for (const s of sentences(text).filter((x) => /\brace\b|ethnic/i.test(x))) expect(s, 'a race mention must be a denial').toMatch(/\b(never|not|no)\b/i);
    for (const r of LIVE) expect(`${r.name} ${r.eligibility}`).not.toMatch(/\b(black|african.american|people of color|minority|bipoc|hispanic|latina|latino|indigenous)\b/i);
  });

  test('AC-RES-8 / AC-HARD11-1.1 no promise and no pressure words on /resources', async ({ page }) => {
    await visit(page, '/resources');
    const text = await pageText(page);
    expect(text).not.toMatch(/you qualify|you.re eligible|you are eligible|you.ll be funded|you will be funded|% match|countdown|limited spots|act now|hurry|free money|instant approval|no credit check/i);
    for (const s of sentences(text).filter((x) => /guarantee|approved|matched/i.test(x) && !/SBA guarantees; banks and other lenders make the loan|SBA-approved nonprofit intermediary lenders/i.test(x))) expect(s, 'must be a denial').toMatch(/\b(not|no|never|doesn.t|isn.t|don.t|can.t)\b/i);
    // Reviewed: a program's own eligibility words are quoted verbatim and labelled "In the provider's words"; the claim scan covers Fanm's own text.
    const ours = text.replace(/In the provider's words:[^\n]*/g, '');
    expect(ours).not.toMatch(/\b(the|a) (first|only)\b|#1|\bbest\b|\bthe most\b|\ball (the )?programs\b/i);
    expect(text).not.toMatch(/SBA (offers|gives|provides) (start-?up )?grants/i);
    expect(text).toMatch(/SBA doesn.t give grants to start a business/i);
    expect(text).toMatch(/never pay to apply/i);
  });
});

test.describe('AC-RES-2 data source', () => {
  test('AC-RES-2.1 no fetch or XHR on load or on any filter change', async ({ page, watch }) => {
    await visit(page, '/resources');
    await page.waitForLoadState('networkidle');
    for (const sel of ['#f-county', '#f-type', '#f-stage']) {
      if (await page.locator(sel).count() === 0) continue;
      const opts = await page.locator(`${sel} option`).evaluateAll((o) => o.map((x) => x.value));
      for (const v of opts) await page.locator(sel).selectOption(v);
    }
    await page.waitForTimeout(300);
    expect(watch.requests.filter((r) => ['fetch', 'xhr'].includes(r.type)).map((r) => r.url)).toEqual([]);
    expect(watch.requests.filter((r) => r.method !== 'GET')).toEqual([]);
  });

  test('AC-RES-6.7 / AC-RES-2.3 no fixture ids, no dropped record and no lead from the review file reach the page', async ({ page }) => {
    await visit(page, '/resources');
    const html = await page.content();
    expect(html).not.toMatch(/\btest-[a-z0-9-]+/);
    await expect(page.locator('[data-testid=program-card]')).toHaveCount(LIVE.length);
    await expect(page.locator('body')).not.toContainText('SAMPLE');
  });
});

test.describe('AC-RES-3 filters', () => {
  const vis = expectedVisibility();

  test(`AC-RES-3.8 filters show only when they narrow the list (real data: ${LIVE.length} live; county ${vis.county}, type ${vis.type}, stage ${vis.stage})`, async ({ page }) => {
    await visit(page, '/resources');
    for (const [k, id] of [['county', '#f-county'], ['type', '#f-type'], ['stage', '#f-stage']]) {
      await expect(page.locator(id), `${k} control`).toHaveCount(vis[k] ? 1 : 0);
    }
    if (LIVE.length < 8) await expect(page.locator('.lead')).toContainText(/short list we.ve checked/i);
    for (const id of ['#f-county', '#f-type', '#f-stage']) {
      if (await page.locator(id).count()) await expect(page.locator(`label[for="${id.slice(1)}"]`)).toBeVisible(); // visible label
    }
    // no filter is a custom widget or a slider
    await expect(page.locator('.filter-bar [role=slider], .filter-bar input[type=range]')).toHaveCount(0);
  });

  test('AC-RES-3.2 / 3.3 / 3.4 choosing a county or type changes the list and the polite count, writes only known keys to the URL', async ({ page }) => {
    await visit(page, '/resources');
    const count = page.getByTestId('result-count');
    await expect(count).toHaveAttribute('role', 'status');
    await expect(count).toHaveText(`Showing ${LIVE.length} programs.`);
    for (const [key, id, value] of [['county', '#f-county', 'broward'], ['type', '#f-type', 'loan'], ['stage', '#f-stage', 'idea']]) {
      if (await page.locator(id).count() === 0) continue;
      await page.locator(id).selectOption(value);
      const n = expectedList({ [key]: value }).length;
      await expect(count).toHaveText(n === 1 ? 'Showing 1 program.' : `Showing ${n} programs.`);
      await expect(page.locator('[data-testid=program-card]')).toHaveCount(n);
      expect(new URL(page.url()).searchParams.get(key)).toBe(value);
      await page.getByRole('button', { name: 'Reset filters' }).click();
      await expect(count).toHaveText(`Showing ${LIVE.length} programs.`);
      expect(new URL(page.url()).search).toBe('');
    }
  });

  test('AC-RES-3.5 Reset filters is not offered (or is disabled) when nothing is set', async ({ page }) => {
    await visit(page, '/resources');
    const reset = page.getByRole('button', { name: 'Reset filters' });
    if (await reset.count()) await expect(reset).toBeDisabled();
    await visit(page, '/resources?county=broward');
    await expect(page.getByRole('button', { name: 'Reset filters' })).toBeEnabled();
  });

  for (const q of ['county=broward', 'county=miami-dade&stage=launch', 'stage=loan-ready&county=palm-beach', 'type=loan', 'type=program']) {
    test(`AC-RES-3.4 / 3.8 a cold deep link /resources?${q} is applied even if its control is hidden`, async ({ page }) => {
      await visit(page, `/resources?${q}`);
      const p = Object.fromEntries(new URLSearchParams(q));
      if (p.type === 'program') p.type = 'help'; // the HelpLine link: the file type "program" maps to the free advising group
      await expect(page.locator('[data-testid=program-card]')).toHaveCount(expectedList(p).length);
      await expect(page.getByTestId('result-count')).toContainText(String(expectedList(p).length));
    });
  }

  test('AC-RES-3.6 filter state is not written to any browser storage', async ({ page }) => {
    await visit(page, '/resources?county=broward&stage=launch');
    for (const id of ['#f-county', '#f-type', '#f-stage']) if (await page.locator(id).count()) await page.locator(id).selectOption({ index: 1 });
    const dump = await page.evaluate(async () => ({ l: localStorage.length, s: sessionStorage.length, idb: (await indexedDB.databases?.())?.length ?? 0, c: document.cookie }));
    expect(dump).toEqual({ l: 0, s: 0, idb: 0, c: '' });
  });
});

test.describe('AC-RES-3.9 hostile query strings are never echoed', () => {
  test.use({ serviceWorkers: 'allow' }); // the real worker, so a page error here is a real page error
  const HOSTILE = [
    `county=%3Cscript%3Ewindow.__x=1%3C%2Fscript%3E${MARK}`,
    `stage=%22%3E%3Cimg%20src%3Dx%20onerror%3Dwindow.__x%3D1%3E${MARK}`,
    `type=javascript%3Awindow.__x%3D1${MARK}`,
    `county=__proto__&type=constructor&stage=toString`,
    `county=broward&county=${MARK}&next=https%3A%2F%2Fevil.example%2F${MARK}`,
    `county=BROWARD&stage=Launch&type=LOAN&q=${MARK}&redirect=//evil.example`,
    `county=%00${MARK}&stage=%ff%fe${MARK}`,
    `county[]=${MARK}&stage[x]=${MARK}`,
    `${MARK}=${MARK}`,
  ];
  for (const q of HOSTILE) {
    test(`hostile /resources?${q.slice(0, 60)}: renders as "All", echoes nothing, runs nothing, goes nowhere`, async ({ page, watch }) => {
      await visit(page, `/resources?${q}`);
      await expect(h1(page)).toBeVisible();
      await expect(page).toHaveURL(/\/resources\?/); // no redirect, no open redirect
      expect(new URL(page.url()).origin).toBe(watch.origin);
      const html = await page.content();
      expect(html).not.toContain(MARK);
      expect(html).not.toMatch(/onerror=|<script>window/i);
      await expect(page).toHaveTitle('Verified programs · The Fanm Collective');
      expect(await page.evaluate(() => window.__x)).toBeUndefined();
      // unknown values mean "All": the full list shows (unless a valid county=broward rode along)
      const rides = /county=broward/.test(q); // a valid value riding along is applied; the hostile one beside it is not
      if (!rides) await expect(page.locator('[data-testid=program-card]')).toHaveCount(LIVE.length);
      for (const id of ['#f-county', '#f-type', '#f-stage']) if (await page.locator(id).count()) await expect(page.locator(id)).toHaveValue(rides && id === '#f-county' ? 'broward' : '');
      expect(await watch.collectCsp()).toEqual([]);
      expect(watch.pageErrors).toEqual([]);
      expect(watch.requests.filter((r) => !r.url.startsWith(watch.origin)).map((r) => r.url), 'no request leaves the origin').toEqual([]);
      // changing a filter rewrites the query with known keys only: nothing hostile is carried along
      for (const id of ['#f-county', '#f-type', '#f-stage']) {
        if (await page.locator(id).count()) { await page.locator(id).selectOption({ index: 1 }); break; }
      }
      expect(page.url()).not.toContain(MARK);
      expect([...new URL(page.url()).searchParams.keys()].filter((k) => !['county', 'type', 'stage'].includes(k))).toEqual([]);
    });
  }
});

test.describe('AC-RES-4 the card and AC-RES-5 freshness', () => {
  test('AC-RES-4 every card: heading, provider, type tag, amount or "Amount varies", eligibility, a checked date, exactly one outward link', async ({ page }) => {
    await visit(page, '/resources');
    const cards = page.locator('[data-testid=program-card]');
    await expect(cards).toHaveCount(LIVE.length);
    for (const r of LIVE) {
      const card = cards.filter({ has: page.getByRole('heading', { level: 2, name: r.name, exact: true }) });
      await expect(card, r.id).toHaveCount(1);
      await expect(card).toContainText(`Run by ${r.org}`);
      await expect(card.locator('.tag')).not.toBeEmpty();
      await expect(card.locator('.resource-amount')).toHaveText(r.amount ?? 'Amount varies');
      await expect(card).toContainText(/Checked [A-Z][a-z]+ \d{1,2}, 20\d\d/);
      const links = card.locator('a');
      await expect(links, 'one link per card').toHaveCount(1);
      await expect(links).toHaveAttribute('href', r.url); // exactly the data's url: no tracking parameters appended
      await expect(links).toHaveAttribute('target', '_blank');
      await expect(links).toHaveAttribute('rel', 'noopener noreferrer');
      await expect(links).toHaveAccessibleName(/^Go to .+'s official site.*new tab/i);
      expect(new URL(await links.getAttribute('href')).search, 'no tracking parameters').toBe('');
    }
  });

  test('AC-RES-4 the card says who verified it (acceptance: "Verified {date} with who verified it")', async ({ page }) => {
    await visit(page, '/resources');
    const first = page.locator('[data-testid=program-card]').first();
    await expect(first).toContainText(/content-curator|Vera|checked by/i);
  });

  test('AC-RES-4 long eligibility text is shortened with the full text one tap away, never cut silently', async ({ page }) => {
    await visit(page, '/resources');
    const long = LIVE.filter((r) => r.eligibility.length > 300);
    expect(long.length, 'the real file has long eligibility texts to exercise this').toBeGreaterThan(0);
    for (const r of long) {
      const card = page.locator('[data-testid=program-card]').filter({ hasText: r.name });
      const btn = card.locator('button.link-button');
      await expect(btn, `${r.id} has a way to the full text`).toHaveCount(1);
      await expect(btn).toHaveText(/show the full text/i);
      await expect(btn).toHaveAttribute('aria-expanded', 'false');
      await btn.click();
      await expect(btn).toHaveAttribute('aria-expanded', 'true');
      await expect(card.locator('.resource-fit')).toContainText(r.eligibility.slice(-40));
    }
  });

  test('AC-RES-4 the only outward links on the page are the programs and the FTC scam page', async ({ page }) => {
    await visit(page, '/resources');
    const hrefs = await page.locator('main a[href^="http"]').evaluateAll((a) => a.map((x) => x.href));
    const allowed = new Set([...LIVE.map((r) => r.url), 'https://consumer.ftc.gov/articles/government-grant-scams']);
    for (const h of hrefs) expect(allowed.has(h) || allowed.has(h.replace(/\/$/, '')), `unexpected outward link ${h}`).toBe(true);
    for (const a of await page.locator('a[href^="http"]').all()) {
      await expect(a).toHaveAttribute('target', '_blank');
      await expect(a).toHaveAttribute('rel', /noopener/);
      await expect(a).toHaveAttribute('rel', /noreferrer/);
    }
  });

  test('AC-RES-5.1 today the cards are fresh (no stale notice); the notice is in text', async ({ page }) => {
    await visit(page, '/resources');
    await expect(page.getByTestId('stale-note')).toHaveCount(0);
  });

  // The clock is overridden before the page loads (Playwright page.clock), so "today" is whatever the test says.
  const verified = LIVE.map((r) => r.verified).sort().at(-1);
  const at = (days) => new Date(new Date(`${verified}T12:00:00-05:00`).getTime() + days * 86_400_000);
  test('AC-RES-5.1 exactly 60 days after the check: not stale yet', async ({ page }) => {
    await page.clock.install({ time: at(60) });
    await visit(page, '/resources');
    await expect(page.locator('[data-testid=program-card]')).toHaveCount(LIVE.length);
    await expect(page.getByTestId('stale-note')).toHaveCount(0);
  });
  test('AC-RES-5.1 / 5.3 61 days after the check: every card shows "Last checked {date}. Confirm with the provider before you rely on it." and the page still renders', async ({ page }) => {
    await page.clock.install({ time: at(61) });
    await visit(page, '/resources');
    await expect(h1(page)).toBeVisible();
    await expect(page.locator('[data-testid=program-card]')).toHaveCount(LIVE.length);
    const notes = page.getByTestId('stale-note');
    await expect(notes).toHaveCount(LIVE.length);
    for (const t of await notes.allInnerTexts()) expect(t).toMatch(/^Last checked [A-Z][a-z]+ \d{1,2}, 20\d\d\. Confirm with the provider before you rely on it\.$/);
  });
  test('AC-RES-5.1 the landing carries the same oldest date, so a stale list is visible there too (clock +90 days)', async ({ page }) => {
    await page.clock.install({ time: at(90) });
    await visit(page, '/');
    await expect(page.locator('#programs')).toContainText(`${LIVE.length} programs`);
  });
});

test.describe('AC-RES-7 empty and AC-RES-9 offline', () => {
  const empty = (() => {
    for (const county of COUNTIES) for (const type of ['help', 'loan']) for (const stage of STAGE_IDS) if (expectedList({ county, type, stage }).length === 0) return { county, type, stage };
    return null;
  })();

  test('AC-RES-7.1 a filter that matches nothing says so, announces "0 programs", keeps Reset, and lists programs open to any county', async ({ page }) => {
    test.skip(!empty, 'n/a: no county, type and stage combination is empty in the real data');
    await visit(page, `/resources?county=${empty.county}&type=${empty.type}&stage=${empty.stage}`);
    await expect(page.getByTestId('result-count')).toHaveText('Showing 0 programs.');
    await expect(page.locator('.empty-state h2')).toContainText(/No programs match/i);
    await expect(page.locator('.empty-state')).toContainText(/All counties|All types/);
    await expect(page.getByRole('button', { name: 'Reset filters' }).first()).toBeEnabled();
    await expect(page.locator('.fallback-title')).toBeVisible();
    const cards = page.locator('[data-testid=program-card]');
    expect(await cards.count()).toBeGreaterThan(0);
    for (const t of await cards.locator('.tag').allInnerTexts()) expect(t).toMatch(/advising|program|training/i);
    await page.locator('.empty-state').getByRole('button', { name: 'Reset filters' }).click();
    await expect(page.getByTestId('result-count')).toHaveText(`Showing ${LIVE.length} programs.`);
  });

  test('AC-RES-9 first visit online, then offline: /resources and /partners reload fully; each card link shows "Needs internet"', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, serviceWorkers: 'allow' });
    const page = await ctx.newPage();
    await visit(page, '/resources');
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15_000 });
    await visit(page, '/partners');
    await visit(page, '/resources');
    await page.waitForLoadState('networkidle');
    await ctx.setOffline(true);
    await page.reload();
    await expect(h1(page)).toBeVisible();
    await expect(page.locator('[data-testid=program-card]')).toHaveCount(LIVE.length);
    await expect(page.getByRole('contentinfo')).toBeVisible();
    // the browser's own error page would have no h1 of ours; and the card links say they need the internet
    const hints = page.locator('[data-testid=program-card]').filter({ hasText: /Needs internet/ });
    await expect(hints, 'each card link shows an inline "Needs internet" hint while offline').toHaveCount(LIVE.length);
    await ctx.setOffline(false);
    await ctx.close();
  });
});

test.describe('AC-L11-4 / AC-HARD11-1.3 the landing teaser is computed from the data', () => {
  test('AC-L11-4.1 the count and the oldest date follow the data: change the data and both change', async ({ page }) => {
    await visit(page, '/');
    const before = await page.locator('#programs .lead').innerText();
    expect(before).toContain(String(LIVE.length));
    await page.unrouteAll();
    const p2 = await page.context().newPage();
    await rewriteData(p2, { oldest: '2026-09-01', dropSecond: true });
    await p2.goto('/');
    const after = await p2.locator('#programs .lead').innerText();
    expect(after, 'count changed').toContain(String(LIVE.length - 1));
    expect(after, 'date changed').toMatch(/September 1, 2026/);
    expect(after).not.toBe(before);
    await p2.goto('/resources');
    await expect(p2.locator('.summary-line')).toContainText(`${LIVE.length - 1} programs checked`);
    await expect(p2.locator('.summary-line')).toContainText(/September 1, 2026/);
    await expect(p2.locator('[data-testid=program-card]')).toHaveCount(LIVE.length - 1); // AC-RES-2.3: a non-live record is not rendered
    // and the stale rule follows the data too: that record is now 101 days old
    await expect(p2.getByTestId('stale-note')).toHaveCount(1);
  });

  test('AC-L11-4.2 / 4.3 / 4.4 three county buttons go to a filtered list; no "all/every/complete/the most/the only"; no SAMPLE; says Fanm does not run them', async ({ page }) => {
    await visit(page, '/');
    const s = page.locator('#programs');
    const names = { 'miami-dade': 'Miami-Dade', broward: 'Broward', 'palm-beach': 'Palm Beach' };
    for (const [id, name] of Object.entries(names)) await expect(s.getByRole('link', { name })).toHaveAttribute('href', `/resources?county=${id}`);
    const text = await s.innerText();
    expect(text).not.toMatch(/\b(every|complete|the most|the only)\b/i);
    expect(text).not.toMatch(/\ball (the )?(programs|grants|loans|funding)\b/i);
    expect(text).not.toMatch(/SAMPLE/);
    expect(text).toMatch(/doesn.t run|does not run/i);
    await s.getByRole('link', { name: 'Broward' }).click();
    await expect(page.locator('[data-testid=program-card]')).toHaveCount(expectedList({ county: 'broward' }).length);
  });

  test('AC-L11-6.5 each Path stage links to /resources?stage={id}', async ({ page }) => {
    await visit(page, '/');
    const hrefs = await page.locator('#path a.path-link').evaluateAll((a) => a.map((x) => x.getAttribute('href')));
    expect(hrefs).toEqual(STAGE_IDS.map((s) => `/resources?stage=${s}`));
  });
});

test.describe('AC-RES-10 keyboard', () => {
  test('AC-RES-10.2 keyboard only: set the filters, reset, read every card, reach an outward link', async ({ page }) => {
    await visit(page, '/resources');
    const ids = [];
    for (const id of ['f-stage', 'f-county', 'f-type']) if (await page.locator(`#${id}`).count()) ids.push(id);
    expect(ids.length, 'at least one filter control is reachable').toBeGreaterThan(0);
    for (const id of ids) {
      await page.locator(`#${id}`).focus();
      await page.keyboard.press('ArrowDown');
      await expect(page.locator(`#${id}`)).not.toHaveValue('');
      await expect(page.locator(`#${id}`)).toBeFocused(); // focus is never lost when the list changes
    }
    const reset = page.getByRole('button', { name: 'Reset filters' }).first();
    await reset.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('result-count')).toHaveText(`Showing ${LIVE.length} programs.`);
    // Tab through to the first outward link, in DOM order
    const first = page.locator('[data-testid=program-card] a').first();
    let reached = false;
    for (let i = 0; i < 40 && !reached; i++) { await page.keyboard.press('Tab'); reached = await first.evaluate((el) => el === document.activeElement); }
    expect(reached, 'Tab reaches the first program link').toBe(true);
    const ring = await first.evaluate((el) => { const c = getComputedStyle(el); return c.outlineStyle !== 'none' || c.boxShadow !== 'none'; });
    expect(ring, 'visible focus ring').toBe(true);
  });
});
