// AC-A11Y-8 (320 px reflow, 200% zoom), AC-V3-4 (200% / 320 px nothing cut off), AC-A11Y-11 (text spacing), AC-A11Y-3 (focus not obscured, 2.4.11),
// AC-A11Y-4 (target size 2.5.8). Chromium zoom is emulated by a smaller CSS viewport at a larger device pixel ratio, which is what
// browser zoom does: 200% of 1280x800 is 640x400 CSS px, 400% is 320x200.
import { test, expect, ANSWERS, h1, startScorecard, answerByPointer, chooseCounty } from '../e2e/fixtures.mjs';

const SPOTS = [
  ['320 px wide (reflow, 400% of 1280)', { width: 320, height: 640 }, 1],
  ['200% zoom (640 CSS px)', { width: 640, height: 480 }, 2],
];

async function overflowReport(page) {
  return page.evaluate(() => {
    const out = { pageScroll: document.documentElement.scrollWidth - document.documentElement.clientWidth, wide: [], clipped: [] };
    const vw = document.documentElement.clientWidth;
    for (const el of document.querySelectorAll('body *')) {
      if (el.closest('[hidden], dialog:not([open]), .sr-only, [aria-hidden=true]')) continue;
      const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
      if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden') continue;
      if (r.right > vw + 1 && cs.position !== 'fixed' && !el.closest('.watermark')) out.wide.push(`${el.tagName.toLowerCase()}.${(el.className || '').toString().split(' ')[0]} right=${Math.round(r.right)}`);
      const clips = ['hidden', 'clip'].includes(cs.overflowY) || ['hidden', 'clip'].includes(cs.overflowX);
      if (clips && el.scrollHeight > el.clientHeight + 2 && el.textContent.trim() && !el.closest('.watermark')) out.clipped.push(`${el.tagName.toLowerCase()}.${(el.className || '').toString().split(' ')[0]} ${el.scrollHeight}>${el.clientHeight}`);
    }
    out.wide = out.wide.slice(0, 8); out.clipped = out.clipped.slice(0, 8);
    return out;
  });
}

for (const [name, viewport, dpr] of SPOTS) {
  test.describe(name, () => {
    test.use({ viewport, deviceScaleFactor: dpr, isMobile: false, hasTouch: false });

    test(`AC-A11Y-8 landing: no two-direction scroll, nothing wider than the screen, nothing clipped`, async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      const r = await overflowReport(page);
      expect(r.pageScroll, 'horizontal page scroll').toBeLessThanOrEqual(0);
      expect(r.wide, 'elements wider than the viewport').toEqual([]);
      expect(r.clipped, 'clipped text').toEqual([]);
    });

    test(`AC-A11Y-8 landing: the mobile menu and the dialog still fit`, async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: /menu/i }).first().click();
      const box = await page.locator('#menu-panel').boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(-1);
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
      await expect(page.locator('#menu-panel').getByRole('button', { name: 'Close' })).toBeInViewport();
      await page.keyboard.press('Escape');
      await page.locator('#pricing').getByRole('button', { name: /Reserve my Member seat/ }).click();
      const d = await page.getByTestId('demo-dialog').boundingBox();
      expect(d.x).toBeGreaterThanOrEqual(-1);
      expect(d.x + d.width).toBeLessThanOrEqual(viewport.width + 1);
      await expect(page.getByTestId('demo-dialog').getByRole('button', { name: 'Close' })).toBeInViewport();
    });

    test(`AC-A11Y-8 Scorecard: Question 1, a question, the county step, results all reflow`, async ({ page }) => {
      const bag = [];
      const check = async (label) => { await page.waitForLoadState('networkidle'); const r = await overflowReport(page); if (r.pageScroll > 0 || r.wide.length || r.clipped.length) bag.push({ label, ...r }); };
      await startScorecard(page);
      await check('question 1 with notices');
      await answerByPointer(page, ANSWERS.mixed);
      await check('county step');
      await page.getByRole('button', { name: /Show my results/ }).click({ force: true });
      await check('county step with the message');
      await chooseCounty(page, 'broward');
      await expect(page.getByTestId('score')).toBeVisible();
      await check('results');
      expect(bag).toEqual([]);
    });

    for (const path of ['/resources', '/resources?county=broward&stage=launch', '/partners']) {
      test(`AC-RES-10.3 / AC-A11Y-8 ${path}: no two-direction scroll, nothing wider than the screen, nothing clipped`, async ({ page }) => {
        await page.goto(path);
        await expect(h1(page)).toBeVisible();
        await page.waitForLoadState('networkidle');
        const r = await overflowReport(page);
        expect(r.pageScroll, 'horizontal page scroll').toBeLessThanOrEqual(0);
        expect(r.wide, 'elements wider than the viewport').toEqual([]);
        expect(r.clipped, 'clipped text').toEqual([]);
      });
    }
  });
}

test.describe('text-only 200% and text spacing', () => {
  test('AC-V3-4 / 1.4.4 landing with root text scaled to 200% at 390 px: no horizontal scroll, the Menu button stays on screen, nothing clipped', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await page.goto('/');
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await page.waitForTimeout(300);
    const r = await overflowReport(page);
    const menu = await page.getByRole('button', { name: /menu/i }).first().boundingBox();
    expect(menu.x + menu.width, `Menu button right edge vs 390 px viewport; overflowing: ${r.wide.join(', ')}`).toBeLessThanOrEqual(391);
    expect(r.pageScroll, `horizontal page scroll; overflowing: ${r.wide.join(', ')}`).toBeLessThanOrEqual(0);
    expect(r.clipped).toEqual([]);
  });

  test('AC-V3-4 / 1.4.4 Scorecard with root text scaled to 200% at 390 px: Question 1, the county step and the results reflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await page.goto('/scorecard');
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    const q = await overflowReport(page);
    expect(q.pageScroll, `question: ${q.wide.join(', ')}`).toBeLessThanOrEqual(0);
    expect(q.clipped).toEqual([]);
    await expect(page.getByRole('button', { name: /^Next/ })).toBeVisible();
    await answerByPointer(page, ANSWERS.mixed);
    const d = await overflowReport(page);
    expect(d.pageScroll, `county step: ${d.wide.join(', ')}`).toBeLessThanOrEqual(0);
    await chooseCounty(page, 'broward');
    await expect(page.getByTestId('score')).toBeVisible();
    const r = await overflowReport(page);
    expect(r.pageScroll, `results: ${r.wide.join(', ')}`).toBeLessThanOrEqual(0);
    expect(r.clipped).toEqual([]);
  });

  // The brief: 200% text reflow at 320 px, on every route and state that has text.
  for (const path of ['/', '/resources', '/partners', '/scorecard']) {
    test(`AC-A11Y-8 / 1.4.4 + 1.4.10 ${path} at 320 px with root text at 200%: no horizontal scroll, nothing clipped, the header controls stay on screen`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(path);
      await expect(h1(page)).toBeVisible();
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      await page.waitForTimeout(300);
      const r = await overflowReport(page);
      expect(r.pageScroll, `horizontal page scroll; overflowing: ${r.wide.join(', ')}`).toBeLessThanOrEqual(0);
      expect(r.wide, 'wider than the viewport').toEqual([]);
      expect(r.clipped, 'clipped text').toEqual([]);
      if (path !== '/scorecard') {
        const menu = await page.getByRole('button', { name: 'Menu' }).boundingBox();
        expect(menu.x + menu.width, 'Menu button right edge').toBeLessThanOrEqual(321);
      }
    });
  }

  test('AC-RES-10.3 /resources at 320 px, 200% text, a long eligibility text expanded: still no scroll in two directions', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/resources');
    await expect(h1(page)).toBeVisible();
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await page.getByRole('button', { name: /show the full text/i }).first().click();
    const r = await overflowReport(page);
    expect(r.pageScroll, r.wide.join(', ')).toBeLessThanOrEqual(0);
    expect(r.clipped).toEqual([]);
  });

  test('AC-A11Y-11 WCAG 1.4.12 text spacing overrides: nothing clipped, no horizontal scroll', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, serviceWorkers: 'block', bypassCSP: true, viewport: { width: 390, height: 780 } }); // bypassCSP only so the test can inject the override stylesheet
    const page = await ctx.newPage();
    for (const path of ['/', '/scorecard', '/resources', '/partners']) {
      await page.goto(path);
      await page.addStyleTag({ content: '*{line-height:1.5 !important;letter-spacing:.12em !important;word-spacing:.16em !important} p{margin-bottom:2em !important}' });
      await page.waitForTimeout(300);
      const r = await overflowReport(page);
      expect(r.pageScroll, `${path} horizontal scroll`).toBeLessThanOrEqual(0);
      expect(r.clipped, `${path} clipped`).toEqual([]);
    }
    await ctx.close();
  });
});

test.describe('focus not obscured (2.4.11) and target size (2.5.8)', () => {
  test('AC-A11Y-3 tabbing the whole landing page: no focused control sits behind the sticky header or the Join bar', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const hidden = [];
    const seen = new Set();
    for (let i = 0; i < 160; i++) {
      await page.keyboard.press('Tab');
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      const r = await page.evaluate(() => {
        const a = document.activeElement;
        if (!a || a === document.body) return null;
        const b = a.getBoundingClientRect();
        if (b.width === 0 || b.height === 0) return { skip: true };
        // sample the four corners and the centre of the focus target, inset by 2px
        const pts = [[b.left + 2, b.top + 2], [b.right - 2, b.top + 2], [b.left + 2, b.bottom - 2], [b.right - 2, b.bottom - 2], [b.left + b.width / 2, b.top + b.height / 2]]
          .filter(([x, y]) => x >= 0 && y >= 0 && x < innerWidth && y < innerHeight);
        const covered = pts.filter(([x, y]) => { const t = document.elementFromPoint(x, y); return t && !(a === t || a.contains(t) || t.contains(a)); });
        const name = (a.getAttribute('aria-label') || a.textContent || a.id || a.tagName).trim().slice(0, 36);
        const by = covered.length ? (document.elementFromPoint(...covered[0]).closest('.glass-bar, .site-header, dialog, .toast')?.className || document.elementFromPoint(...covered[0]).tagName) : '';
        return { name, inView: pts.length > 0, covered: covered.length, total: pts.length, by, key: name + b.top };
      });
      if (!r || r.skip) continue;
      if (seen.has(r.key)) break; // wrapped around
      seen.add(r.key);
      if (r.inView && r.covered === r.total) hidden.push(`${r.name} (fully behind ${r.by})`);
      else if (r.inView && r.covered > 0 && /glass|header|bar/.test(r.by)) hidden.push(`${r.name} (partly behind ${r.by}: ${r.covered}/${r.total} points)`);
    }
    expect(seen.size, 'tab stops visited').toBeGreaterThan(30);
    expect(hidden, 'focused controls obscured by sticky UI').toEqual([]);
  });

  test('AC-A11Y-3 scroll-padding keeps focused and jumped-to content clear of the sticky header', async ({ page }) => {
    await page.goto('/');
    const pad = await page.evaluate(() => ({ top: parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0, header: document.querySelector('.site-header').getBoundingClientRect().height }));
    expect(pad.top, `scroll-padding-top ${pad.top} vs header ${pad.header}`).toBeGreaterThanOrEqual(pad.header - 1);
  });

  test('AC-A11Y-3 / 2.4.11 at 320 px with root text at 200% the header is no taller than scroll-padding-top, on every route', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, viewport: { width: 320, height: 700 }, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '200%'; }); });
    const rows = [];
    for (const path of ['/', '/scorecard', '/resources', '/partners']) {
      await page.goto(path);
      await expect(page.locator('main h1')).toBeVisible();
      rows.push(await page.evaluate((p) => ({ path: p, top: parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0, header: document.querySelector('.site-header')?.getBoundingClientRect().height ?? 0 }), path));
    }
    await ctx.close();
    for (const r of rows) expect(r.top, `${r.path}: scroll-padding-top ${r.top} vs header ${r.header}`).toBeGreaterThanOrEqual(r.header - 1);
  });

  test('AC-A11Y-4 every visible interactive control is at least 24x24 CSS px on the landing, the Scorecard (Q1 and Q9), /resources and /partners (2.5.8)', async ({ page }) => {
    const small = [];
    const measure = (label) => page.evaluate((lab) => [...document.querySelectorAll('button, input:not([type=hidden]), select, summary, a.btn, label.answer, .link-button')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !el.closest('[hidden], dialog:not([open])') && getComputedStyle(el).visibility !== 'hidden'; })
      .filter((el) => { const t = el.matches('input[type=radio], input[type=checkbox]') ? el.closest('label') ?? el : el; const r = t.getBoundingClientRect(); return r.width < 24 || r.height < 24; })
      .map((el) => `${lab}: ${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30)}" ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`), label);
    for (const p of ['/', '/scorecard', '/resources', '/partners']) { await page.goto(p); small.push(...await measure(p)); }
    await page.goto('/scorecard');
    await answerByPointer(page, ANSWERS.mixed);
    small.push(...await measure('/scorecard q9'));
    await chooseCounty(page, 'broward');
    small.push(...await measure('/scorecard results'));
    expect(small).toEqual([]);
  });
});
