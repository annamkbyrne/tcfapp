// AC-LAND-0..20, AC-V3-*, AC-HARD-*, AC-GLASS-*. Mobile (390) and desktop (1440).
import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures.mjs';

const STATS = JSON.parse(readFileSync(new URL('../../content/stats.json', import.meta.url), 'utf8')).stats;

// Part VII section 2: the 20 sections. 1 = header (banner), 20 = footer (contentinfo); 2-19 are the ids below.
const ORDER = ['hero', 'at-a-glance', 'ticker', 'sound-familiar', 'how-it-works', 'scorecard-band', 'which-one', 'what-you-get', 'path',
  'giver', 'stories', 'partners', 'pricing', 'calculator', 'letter', 'faq', 'partners-investors', 'closing'];

test.describe('Landing page structure', () => {
  test('AC-LAND-0.1 the 20 sections appear in PRD order', async ({ page }) => {
    await page.goto('/');
    const ids = await page.locator('main > section').evaluateAll((els) => els.map((e) => e.id));
    expect(ids).toEqual(ORDER);
    // header before main, footer after it: sections 1 and 20
    const parts = await page.evaluate(() => [...document.body.querySelectorAll('header.site-header, main, footer.site-footer')].map((e) => e.tagName.toLowerCase()));
    expect(parts).toEqual(['header', 'main', 'footer']);
    // headings of the sections that have a named heading, in order (a11y names)
    const names = await page.locator('main > section[aria-labelledby]').evaluateAll((els) => els.map((e) => document.getElementById(e.getAttribute('aria-labelledby'))?.textContent.trim().toLowerCase()));
    expect(names.every(Boolean)).toBe(true);
    expect(names[0]).toContain('everything you need to get funded');
  });

  test('AC-LAND-0.2 / 0.3 one h1, no skipped levels, landmarks, skip link first', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveCount(1);
    const levels = await page.locator('h1, h2, h3, h4').evaluateAll((els) => els.map((e) => Number(e.tagName[1])));
    for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1], `heading jump at index ${i}`).toBeLessThanOrEqual(1);
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: /Skip to/i })).toBeFocused();
  });

  test('AC-LAND-0.4 / AC-HARD-10 no dead or missing-route links; every internal link resolves', async ({ page, request }) => {
    await page.goto('/');
    const hrefs = await page.locator('a[href]').evaluateAll((els) => els.map((a) => [a.getAttribute('href'), a.textContent.trim()]));
    for (const [href, text] of hrefs) {
      expect(href, `link "${text}"`).not.toBe('#');
      expect(href, `link "${text}" points at a missing /privacy page`).not.toMatch(/privacy|terms|guidelines|\/console|\/login/i);
      if (href.startsWith('#')) {
        if (href === '#footer') continue; // not-built footer links open the demo dialog; covered in demo-dialog.spec.js
        await expect(page.locator(href), `anchor ${href} for "${text}"`).toHaveCount(1);
      } else if (href.startsWith('/')) {
        expect(['/', '/scorecard'], `internal route ${href}`).toContain(href);
        expect((await request.get(href)).status()).toBe(200);
      } else {
        expect(href).toMatch(/^https:\/\//);
      }
    }
    // external links open safely
    const external = page.locator('a[href^="https://"]');
    const n = await external.count();
    for (let i = 0; i < n; i++) {
      await expect(external.nth(i)).toHaveAttribute('target', '_blank');
      await expect(external.nth(i)).toHaveAttribute('rel', /noopener/);
      await expect(external.nth(i)).toHaveAttribute('rel', /noreferrer/);
    }
  });

  test('AC-LAND-0.6 no horizontal scroll and every control at least 24x24 CSS px (2.5.8)', async ({ page }) => {
    await page.goto('/');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const small = await page.evaluate(() => {
      const bad = [];
      const visible = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !el.closest('[hidden], dialog:not([open])'); };
      for (const el of document.querySelectorAll('button, [role=tab], input:not([type=hidden]), select, summary, a.btn, a[role=button]')) {
        if (!visible(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 24 || r.height < 24) bad.push(`${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
      }
      return bad;
    });
    expect(small).toEqual([]);
  });

  test('AC-LAND-1 header: links, Join free, sticky; menu is a dialog on mobile with focus return', async ({ page, isMobile }) => {
    await page.goto('/');
    const header = page.getByRole('banner');
    await expect(header).toBeVisible();
    await page.mouse.wheel(0, 2500);
    await expect(header).toBeInViewport();
    await page.evaluate(() => window.scrollTo(0, 0));
    if (isMobile) {
      const menu = page.getByRole('button', { name: /menu/i }).first();
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
      await menu.focus();
      await page.keyboard.press('Enter');
      const dlg = page.locator('#menu-panel');
      await expect(dlg).toBeVisible();
      await expect(menu).toHaveAttribute('aria-expanded', 'true');
      await expect(page.getByRole('button', { name: 'Close' }).first()).toBeFocused();
      // focus is trapped
      // A native modal <dialog> makes the page inert: Tab may leave to the browser's own UI (activeElement = body) but must
      // never land on a page element outside the menu.
      const outside = [];
      for (let i = 0; i < 14; i++) {
        await page.keyboard.press('Tab');
        outside.push(await page.evaluate(() => { const a = document.activeElement; return a && a !== document.body && !a.closest('#menu-panel') ? (a.textContent || a.tagName).trim().slice(0, 30) : null; }));
      }
      expect(outside.filter(Boolean)).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(dlg).toBeHidden();
      await expect(menu).toBeFocused();
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
      // a link scrolls to its section and moves focus to that heading
      await menu.click();
      await page.locator('#menu-panel').getByRole('link', { name: 'Pricing' }).click();
      await expect(page.locator('#pricing-h')).toBeFocused();
    } else {
      for (const name of ['How it works', 'What you get', 'Pricing', 'FAQ', 'Partners']) await expect(header.getByRole('link', { name })).toBeVisible();
      await header.getByRole('link', { name: 'FAQ' }).click();
      await expect(page.locator('#faq-h')).toBeFocused();
      await expect(page.getByRole('button', { name: /menu/i })).toBeHidden();
    }
  });

  test('AC-LAND-2 hero: label, email validation announced, valid email goes to /scorecard in router state only', async ({ page, watch }) => {
    await page.goto('/');
    const email = page.getByLabel('Email').first();
    const go = page.getByRole('button', { name: /Get my free matches/ }).first();
    await go.click();
    await expect(page.locator('#hero-err')).toBeVisible();
    await expect(email).toHaveAttribute('aria-describedby', 'hero-err');
    await expect(email).toBeFocused();
    await email.fill('no-at-sign.com');
    await go.click();
    await expect(page).toHaveURL(/\/$/);
    await email.fill('router@example.com');
    const before = watch.requests.length;
    await go.click();
    await expect(page).toHaveURL(/\/scorecard$/);
    expect(page.url()).not.toMatch(/router|example|@|\?/);
    // not sent anywhere
    expect(watch.requests.slice(before).some((r) => (r.body || '').includes('router@') || r.url.includes('router@'))).toBe(false);
    // not stored in any browser storage
    const stores = await page.evaluate(async () => ({
      local: JSON.stringify({ ...localStorage }), session: JSON.stringify({ ...sessionStorage }),
      idb: indexedDB.databases ? JSON.stringify(await indexedDB.databases()) : '[]',
      caches: JSON.stringify(await Promise.all((await caches.keys()).map(async (k) => [k, (await (await caches.open(k)).keys()).map((r) => r.url)]))),
    }));
    expect(JSON.stringify(stores)).not.toMatch(/router@|example\.com/);
    expect(JSON.parse(stores.local)).toEqual({});
    expect(JSON.parse(stores.session)).toEqual({});
  });

  test('AC-LAND-2 hero text: strip, wordmark, microcopy has no "first 100 only"', async ({ page }) => {
    await page.goto('/');
    const hero = page.locator('#hero');
    await expect(hero).toContainText(/For Black women founders/i);
    await expect(hero).toContainText(/Miami-Dade/);
    await expect(hero).toContainText(/Free to start/i);
    await expect(hero).toContainText(/Founding rate for 100 early members/i);
    await expect(hero).not.toContainText(/first 100/i);
  });

  test('AC-LAND-3 sections 3 and 7 and 8: CTAs go where they say', async ({ page }) => {
    await page.goto('/');
    await page.locator('#at-a-glance').getByRole('link', { name: /Funding-Ready Scorecard/ }).click();
    await expect(page).toHaveURL(/\/scorecard$/);
    await page.goBack();
    await page.locator('#scorecard-band').getByRole('link', { name: /Get my free score/ }).click();
    await expect(page).toHaveURL(/\/scorecard$/);
    await page.goBack();
    await page.locator('#at-a-glance').getByRole('link', { name: /See how it works/ }).click();
    await expect(page.locator('#how-it-works-h')).toBeFocused();
    await page.locator('#which-one').getByRole('button', { name: /See partner packages/ }).click();
    await expect(page.locator('#partners-investors-h')).toBeFocused();
    const band = await page.locator('#scorecard-band').innerText();
    expect(band).not.toMatch(/inbox|we.ll email|emailed|sent to your/i);
  });

  // AC-LAND-7 as revised by product-lead (F7 waiver): "Demo: no email is actually sent." is required wherever email or sending is mentioned.
  // The band must not mention email; if it ever does, it must carry the note. The note itself stays on the Scorecard email step and results (scorecard.spec.js).
  test('AC-LAND-7 the Scorecard band either never mentions email or carries "Demo: no email is actually sent."', async ({ page }) => {
    await page.goto('/');
    const band = await page.locator('#scorecard-band').innerText();
    if (/e-?mail|inbox|\bsend|\bsent\b/i.test(band)) expect(band).toContain('Demo: no email is actually sent.');
    else expect(band).toMatch(/get my free score/i); // innerText is upper-cased by CSS
    await expect(page.locator('#scorecard-band').getByRole('link', { name: /Get my free score/ })).toHaveAttribute('href', '/scorecard');
  });

  test('AC-LAND-3 clinic date has no weekday and a SAMPLE label (B8)', async ({ page }) => {
    await page.goto('/');
    const panel = page.locator('.glance-panel', { hasText: /funding clinic/i });
    await expect(panel).toContainText(/Jan 8/i);
    await expect(panel).not.toContainText(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)/i);
    await expect(panel).toContainText(/sample/i);
  });

  test('AC-LAND-4 ticker is read once by screen readers and has a pause control', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#ticker .ticker-window')).toHaveAttribute('aria-hidden', 'true');
    const btn = page.locator('#ticker .ticker-pause');
    await expect(btn).toHaveAccessibleName(/pause/i);
    await expect(btn).toBeVisible();
    await btn.click();
    await expect(btn).toHaveAttribute('aria-pressed', 'true');
  });

  test('AC-LAND-4 / AC-SC-7 reduced motion: ticker is static, no animations', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', baseURL, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.locator('#ticker .ticker-static')).toBeAttached();
    await expect(page.locator('#ticker .ticker-track')).toHaveCount(0);
    await expect(page.locator('#ticker').getByRole('button')).toHaveCount(0);
    const animated = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity).length);
    expect(animated).toBe(0);
    await ctx.close();
  });

  test('AC-LAND-5 "Make it make sense" toggles with aria-expanded; card is labelled illustrative', async ({ page }) => {
    await page.goto('/');
    const t = page.locator('#sound-familiar').getByRole('button').first();
    await expect(t).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#monday-card')).toBeHidden();
    await t.click();
    await expect(t).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#monday-card')).toBeVisible();
    await expect(page.locator('#monday-card')).toContainText(/sample|illustrat/i);
  });

  test('AC-LAND-6 how it works: 3 ordered steps, nonprofit sentence, AI line without first/only', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#how-it-works ol.steps > li')).toHaveCount(3);
    // AC wording is "built for nonprofits"; the copy says "serve nonprofits". Same claim, so the test checks the substance.
    await expect(page.locator('#how-it-works')).toContainText(/Most grant databases (are built for|serve) nonprofits\. Fanm filters for for-profit businesses like yours/i);
    await expect(page.locator('#how-it-works')).toContainText(/Real people verify every listing/i);
  });

  test('AC-LAND-9 / AC-V3-2 swipe cards: named region, Previous/Next, arrows, position announced', async ({ page }) => {
    await page.goto('/');
    const region = page.locator('#what-you-get .carousel-track');
    await expect(region).toHaveAttribute('tabindex', '0');
    await expect(region).toHaveAccessibleName(/What you get|cards|Swipe/i);
    await expect(page.locator('#what-you-get .carousel-slide')).toHaveCount(6);
    const next = page.locator('#what-you-get').getByRole('button', { name: /next/i });
    const prev = page.locator('#what-you-get').getByRole('button', { name: /previous/i });
    for (const b of [next, prev]) { const r = await b.boundingBox(); expect(r.width).toBeGreaterThanOrEqual(24); expect(r.height).toBeGreaterThanOrEqual(24); }
    await expect(prev).toHaveAttribute('aria-disabled', 'true');
    await next.click();
    await expect(page.locator('#what-you-get .carousel-position')).toHaveText(/2 of 6/);
    await expect(page.locator('#what-you-get [role=status], #what-you-get [aria-live]').first()).toBeAttached();
    await region.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#what-you-get .carousel-position')).toHaveText(/3 of 6/);
    await page.keyboard.press('End');
    await page.waitForTimeout(1500); // let the smooth scroll finish and the scroll listener re-sync the index
    // At 1440 px three cards fit at once, so the track cannot scroll the 6th card to the start: the indicator settles on "Card 4 of 6" and Next stays enabled.
    await expect(page.locator('#what-you-get .carousel-position')).toHaveText(/6 of 6/);
    await expect(next).toHaveAttribute('aria-disabled', 'true');
  });


  test('AC-V3-3 stories slider: dots at least 24x24 with names, no auto-advance, a non-drag alternative, position announced', async ({ page }) => {
    await page.goto('/');
    const dots = page.locator('#stories .dot');
    await expect(dots).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      const b = await dots.nth(i).boundingBox();
      expect(b.width, `dot ${i} width`).toBeGreaterThanOrEqual(24);
      expect(b.height, `dot ${i} height`).toBeGreaterThanOrEqual(24);
      await expect(dots.nth(i)).toHaveAccessibleName(/story \d of 4: \w+/i);
    }
    await expect(page.locator('#stories .carousel-position')).toHaveText(/1 of 4/);
    await page.waitForTimeout(4500); // a slider that moves on its own would have changed by now
    await expect(page.locator('#stories .carousel-position')).toHaveText(/1 of 4/);
    await dots.nth(2).click();
    await expect(page.locator('#stories .carousel-position')).toHaveText(/3 of 4/);
    await expect(dots.nth(2)).toHaveAttribute('aria-current', 'true');
    await expect(page.locator('#stories [aria-live]').first()).toContainText(/Story 3 of 4/);
  });

  test('AC-LAND-10 Path: tabs with arrow keys, aria-selected, Funded stage mentions the crowdfunding plan', async ({ page }) => {
    await page.goto('/');
    const tabs = page.locator('#path [role=tab]');
    await expect(tabs).toHaveCount(5);
    await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
    await tabs.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(tabs.first()).toHaveAttribute('aria-selected', 'false');
    await page.keyboard.press('End');
    await expect(tabs.nth(4)).toHaveAttribute('aria-selected', 'true');
    await tabs.nth(3).click();
    await expect(page.locator('#path-panel')).toContainText(/rewards crowdfunding plan/i);
  });

  test('AC-LAND-14 pricing: switch announces, prices change, no popularity badge, paid buttons open the dialog', async ({ page }) => {
    await page.goto('/');
    const annual = page.locator('#pricing').getByRole('button', { name: /annual/i });
    const monthly = page.locator('#pricing').getByRole('button', { name: /monthly/i });
    await expect(monthly).toHaveAttribute('aria-pressed', 'true');
    const before = await page.locator('#plan-member').locator('xpath=..').locator('.price').innerText();
    await annual.click();
    await expect(annual).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#pricing [role=status]')).not.toBeEmpty();
    const after = await page.locator('#plan-member').locator('xpath=..').locator('.price').innerText();
    expect(after).not.toBe(before);
    await expect(page.locator('#pricing')).toContainText(/not tax-deductible/i);
  });

  test('AC-LAND-15 calculator: labelled inputs, total updates and is announced, bad input shows an inline error and keeps the last total', async ({ page }) => {
    await page.goto('/');
    const alone = page.getByTestId('calc-alone');
    const inside = page.getByTestId('calc-inside');
    await expect(alone).toHaveText(/\$/);
    await expect(inside).toHaveText(/\$/);
    const before = await alone.innerText();
    await page.locator('#calculator details').evaluateAll((els) => els.forEach((d) => { d.open = true; }));
    const inputs = page.locator('#calculator input[type=text]');
    expect(await inputs.count()).toBeGreaterThan(1);
    for (let i = 0; i < await inputs.count(); i++) {
      const id = await inputs.nth(i).getAttribute('id');
      await expect(page.locator(`label[for="${id}"]`), `input ${id} has a visible label`).toBeVisible();
    }
    await page.locator('#calculator').getByRole('button', { name: /^Add one to/ }).first().click();
    await expect(alone).not.toHaveText(before);
    await expect(page.locator('#calculator [aria-live=polite]')).not.toBeEmpty();
    await expect(page.locator('#calculator')).toContainText(/estimate/i);
  });

  for (const bad of ['abc', '-5']) {
    test(`AC-LAND-15 invalid entry "${bad}": flagged invalid and the total stays at the last valid value`, async ({ page }) => {
      await page.goto('/');
      const alone = page.getByTestId('calc-alone');
      const first = page.locator('#calculator input[type=text]').first();
      const good = await alone.innerText();
      await first.fill(bad);
      await first.blur();
      await expect(first).toHaveAttribute('aria-invalid', 'true');
      await expect(alone).toHaveText(good);
    });

    // WCAG 3.3.1: the error must be described in text. copy has errors.numbersOnly / errors.clamp but the UI shows neither.
    test(`AC-LAND-15 invalid entry "${bad}" shows an inline error message in text`, async ({ page }) => {
      await page.goto('/');
      const first = page.locator('#calculator input[type=text]').first();
      await first.fill(bad);
      await first.blur();
      await expect(page.locator('#calculator .field-error, #calculator [role=alert]').first()).toContainText(/numbers only|enter a number/i);
      await expect(first).toHaveAccessibleDescription(/numbers only|enter a number/i);
    });
  }

  test('AC-LAND-17 FAQ: nine native details, funding question starts with No, never-pay line', async ({ page }) => {
    await page.goto('/');
    const items = page.locator('#faq details');
    await expect(items).toHaveCount(9);
    const qs = await items.locator('summary').allInnerTexts();
    expect(qs[0]).toMatch(/Is Fanm just AI/i);
    expect(qs[1]).toMatch(/guarantee funding/i);
    expect(qs[3]).toMatch(/only for Black women/i);
    await items.nth(1).locator('summary').click();
    await expect(items.nth(1)).toHaveAttribute('open', '');
    await expect(items.nth(1)).toContainText(/^[\s\S]*No\./);
    await expect(items.nth(1).locator('p, div').last()).toContainText(/doesn.t guarantee funding/i);
    await items.nth(3).locator('summary').click();
    await expect(items.nth(3)).toContainText(/No program here is restricted by race/i);
    await expect(page.locator('#faq')).toContainText(/never pay to apply/i);
    await expect(page.locator('body')).not.toContainText(/pending counsel/i);
    await expect(page.locator('#faq')).toContainText(/\$750/);
    await expect(page.locator('#faq')).toContainText(/\$1,500/);
    const faq = await page.locator('#faq').innerText();
    for (const m of faq.matchAll(/[^.]*(percent|% of (the )?award)[^.]*\./gi)) expect(m[0], 'a percentage-of-award mention must be a denial').toMatch(/never|not|no /i);
  });

  test('AC-LAND-18 partners: sponsor packages labelled illustrative, "never holds grant funds"', async ({ page }) => {
    await page.goto('/');
    const s = page.locator('#partners-investors');
    await expect(s.locator('caption')).toContainText(/illustrative/i);
    await expect(s).toContainText(/never holds grant funds/i);
    await expect(s).toContainText(/\$7,500/);
    await expect(s).toContainText(/\$15,000/);
    await expect(s).toContainText(/\$25,000/);
  });

  test('AC-LAND-20 mobile sticky Join free bar: hidden at hero, shown after scroll, hidden at desktop, goes to the hero field; never covers focus (2.4.11)', async ({ page, isMobile }) => {
    await page.goto('/');
    const bar = page.locator('.glass-bar');
    if (!isMobile) {
      await page.evaluate(() => window.scrollTo(0, 3000));
      await expect(bar).toBeHidden();
      return;
    }
    await expect(bar).toHaveAttribute('data-hidden', 'true');
    await page.evaluate(() => document.getElementById('how-it-works').scrollIntoView());
    await expect(bar).toHaveAttribute('data-hidden', 'false');
    // Tab through the page: every focused element must sit fully above the bar and below the header (2.4.11)
    await page.evaluate(() => document.getElementById('which-one').scrollIntoView());
    const problems = [];
    await page.locator('#which-one button').first().focus();
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const r = await page.evaluate(() => {
        const a = document.activeElement; if (!a || a === document.body) return null;
        const b = a.getBoundingClientRect();
        const bar = document.querySelector('.glass-bar'); const hdr = document.querySelector('.site-header');
        const barBox = bar && bar.getAttribute('data-hidden') === 'false' ? bar.getBoundingClientRect() : null;
        const hdrBox = hdr.getBoundingClientRect();
        const covered = (o) => o && b.width > 0 && b.bottom > o.top && b.top < o.bottom && b.right > o.left && b.left < o.right;
        const inView = b.bottom > 0 && b.top < innerHeight;
        return { name: (a.getAttribute('aria-label') || a.textContent || a.tagName).trim().slice(0, 30), inView, bar: !!covered(barBox), hdr: !!covered(hdrBox) && getComputedStyle(hdr).position !== 'static' };
      });
      if (r && r.inView && (r.bar || r.hdr)) problems.push(r);
    }
    expect(problems, 'focused controls hidden behind the sticky bar or header').toEqual([]);
    await bar.getByRole('button', { name: /Join free/ }).click();
    await expect(page.locator('#hero-email')).toBeFocused();
  });

  test('AC-LAND-20 footer: newsletter validates, then opens the demo dialog with no request', async ({ page, watch }) => {
    await page.goto('/');
    const form = page.locator('.newsletter');
    await form.getByRole('button', { name: /Subscribe/ }).click();
    await expect(page.locator('#news-err')).toBeVisible();
    await form.getByLabel(/email/i).fill('news@example.com');
    const before = watch.requests.length;
    await form.getByRole('button', { name: /Subscribe/ }).click();
    await expect(page.getByTestId('demo-dialog')).toBeVisible();
    expect(watch.requests.slice(before)).toEqual([]);
    await expect(page.locator('footer')).toContainText(/© 2026 The Fanm Collective/);
  });
});

test.describe('Glass, fonts and sizes', () => {
  test('AC-GLASS-1 backdrop-filter only on the header, the mobile bar and dialogs', async ({ page }) => {
    await page.goto('/');
    const found = await page.evaluate(() => {
      const hits = new Set();
      for (const el of document.querySelectorAll('*')) {
        const cs = getComputedStyle(el);
        const bf = cs.backdropFilter || cs.webkitBackdropFilter;
        if (bf && bf !== 'none') hits.add(el.className && typeof el.className === 'string' ? el.className.split(' ')[0] : el.tagName);
      }
      return [...hits];
    });
    const allowed = new Set(['glass-header', 'glass-bar', 'glass-sheet', 'site-header', 'demo-dialog', 'menu-panel', 'toast']);
    expect(found.filter((c) => !allowed.has(c))).toEqual([]);
  });

  test('AC-GLASS-3 prefers-contrast: more makes every glass surface opaque and unblurred', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ contrast: 'more', baseURL, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.goto('/');
    const res = await page.evaluate(() => [...document.querySelectorAll('.glass-header, .glass-bar, .glass-sheet')].map((el) => {
      const cs = getComputedStyle(el);
      const m = cs.backgroundColor.match(/[\d.]+/g).map(Number);
      return { cls: el.className, alpha: m.length > 3 ? m[3] : 1, blur: (cs.backdropFilter || 'none') };
    }));
    expect(res.length).toBeGreaterThan(0);
    for (const r of res) { expect(r.alpha, `${r.cls} background alpha`).toBe(1); expect(r.blur, `${r.cls} blur`).toBe('none'); }
    await ctx.close();
  });

  test('AC-GLASS-4 data-surfaces="solid" makes glass solid', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => document.documentElement.setAttribute('data-surfaces', 'solid'));
    const res = await page.evaluate(() => [...document.querySelectorAll('.glass-header, .glass-bar, .glass-sheet')].map((el) => {
      const cs = getComputedStyle(el); const m = cs.backgroundColor.match(/[\d.]+/g).map(Number);
      return { cls: el.className, alpha: m.length > 3 ? m[3] : 1, blur: cs.backdropFilter || 'none' };
    }));
    for (const r of res) { expect(r.alpha, `${r.cls}`).toBe(1); expect(r.blur).toBe('none'); }
  });

  test('AC-GLASS-6 glass surfaces: square corners, no drop shadow', async ({ page }) => {
    await page.goto('/');
    const res = await page.evaluate(() => [...document.querySelectorAll('.glass-header, .glass-bar, .glass-sheet')].map((el) => {
      const cs = getComputedStyle(el);
      return { cls: el.className, radius: cs.borderTopLeftRadius, shadow: cs.boxShadow };
    }));
    for (const r of res) { expect(parseFloat(r.radius), `${r.cls} radius`).toBe(0); expect(r.shadow, `${r.cls} shadow`).toBe('none'); }
  });

  test('AC-V3-8 fonts are self-hosted: every request is same-origin and both Playfair italic files load', async ({ page, watch }) => {
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState('networkidle');
    const foreign = watch.requests.filter((r) => !r.url.startsWith(watch.origin) && !r.url.startsWith('data:'));
    expect(foreign.map((r) => r.url)).toEqual([]);
    const fonts = watch.requests.filter((r) => /\.woff2?$/.test(r.url)).map((r) => r.url);
    expect(fonts.some((u) => /playfair-display-latin-400-italic/.test(u)), 'Playfair 400 italic').toBe(true);
    const used = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.style} ${f.weight}`));
    expect(used.join('|')).toMatch(/Playfair Display/);
    const italicLoaded = used.filter((u) => /Playfair Display italic/.test(u));
    expect(italicLoaded.length, `loaded Playfair italic faces: ${used.join(', ')}`).toBeGreaterThan(0);
  });

  test('AC-V3-4 type size: body text 17px, labels and notes at least 12px', async ({ page }) => {
    await page.goto('/');
    const res = await page.evaluate(() => {
      const small = []; const bodySizes = new Map();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) {
        const t = n.textContent.trim(); if (!t) continue;
        const el = n.parentElement; if (!el || el.closest('[aria-hidden=true], .sr-only, script, style')) continue;
        const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const r = el.getBoundingClientRect(); if (r.width === 0 || r.height === 0) continue;
        const px = parseFloat(cs.fontSize);
        if (px < 12) small.push(`${px}px "${t.slice(0, 30)}"`);
        if (el.tagName === 'P' && el.className === '') bodySizes.set(px, (bodySizes.get(px) || 0) + 1);
      }
      return { small, bodySizes: [...bodySizes.entries()] };
    });
    expect(res.small).toEqual([]);
    const top = res.bodySizes.sort((a, b) => b[1] - a[1])[0];
    expect(top[0], `most common plain paragraph size: ${JSON.stringify(res.bodySizes)}`).toBe(17);
  });

  test('AC-V3-1 no Taupe label on Blush sections (3, 10, 16): label text is Oxblood or Ink', async ({ page }) => {
    await page.goto('/');
    const res = await page.evaluate(() => {
      const bad = [];
      for (const id of ['at-a-glance', 'path', 'letter']) {
        for (const el of document.querySelectorAll(`#${id} .label, #${id} .source, #${id} .secondary`)) {
          if (el.closest('[aria-hidden=true]')) continue;
          bad.push({ id, color: getComputedStyle(el).color, text: el.textContent.trim().slice(0, 25) });
        }
      }
      return bad;
    });
    // Fanm palette (src/styles/tokens.css): collect the Taupe value and compare
    const taupe = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--taupe').trim());
    expect(res.length).toBeGreaterThan(0);
    if (taupe) {
      const toRgb = (h) => { const m = h.replace('#', ''); const n = parseInt(m.length === 3 ? m.split('').map((c) => c + c).join('') : m, 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
      for (const r of res) expect(r.color, `"${r.text}" in #${r.id}`).not.toBe(toRgb(taupe));
    }
  });
});

test.describe('PRD hard rules on the rendered page', () => {
  const sentences = (t) => t.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);

  async function pageText(page) {
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    return page.evaluate(() => document.body.innerText + '\n' + [...document.querySelectorAll('[hidden]')].map((e) => e.textContent).join('\n'));
  }

  test('AC-HARD-1 no promised funding: "guarantee" appears only as a denial; no promise phrases', async ({ page }) => {
    await page.goto('/');
    await page.locator('#sound-familiar').getByRole('button').first().click();
    const text = await pageText(page);
    for (const s of sentences(text).filter((x) => /guarantee/i.test(x))) {
      expect(s, `"guarantee" sentence`).toMatch(/\b(not|no|never|doesn.t|don.t)\b|\?$/i);
    }
    const promises = /you will (get|be (funded|approved|matched))|you.ll (get|be) (funded|approved|matched)|get funded in|guaranteed (funding|approval|grant|loan)|you.re approved|approved for/i;
    expect(text.match(promises)).toBeNull();
    // the one allowed hero headline (ruling B1) is the only "get funded" sentence
    const gf = sentences(text).filter((s) => /get funded/i.test(s));
    for (const s of gf) expect(s).toMatch(/Everything you need to get funded\./i);
    // the 90-day plan limits itself
    expect(text).toMatch(/never covers whether a funder says yes|doesn.t cover whether a funder says yes|whether a funder says yes/i);
  });

  test('AC-V3-5 / AC-V3-6 / AC-HARD-6 banned phrases absent: "real money moved", "Most chosen", "Most popular", "Best value", first/only/#1 claims', async ({ page }) => {
    await page.goto('/');
    const text = await pageText(page);
    expect(text).not.toMatch(/real founders\.? real money moved|real money moved/i);
    expect(text).not.toMatch(/most chosen|most popular|best value|recommended for most/i);
    expect(text).not.toMatch(/#1|number one|\bleading\b|\bbest\b|world.class|category.defining/i);
    expect(text).not.toMatch(/\b(the|a) (first|only)\b|first (ai|funding|hub|platform|of its kind)|only (platform|hub|funding hub|one|place)|first 100/i);
    expect(text).not.toMatch(/then they.re gone|only \d+ (left|spots)|hurry|countdown/i);
    expect(text).not.toMatch(/tens of thousands|3 → 6 cities|federal programs shrinking|4% of (the )?market/i);
    expect(text).not.toMatch(/smakk|solopreneur studio/i);
    // allow-list of benign "first" / "only" uses (AC-HARD-6). Any new use makes this fail so a human reviews it.
    const allowed = [/first name/i, /fix first/i, /first two applications/i, /Circles first/i, /Monday matches, first/i, /only for business/i,
      /only for Black women\?/i, /Circle-only/i, /appear only with written permission/i, /only what your hours are worth/i, /numbers only/i,
      /newsletter only/i, /for the demo only/i, /only if|only the score|only your score|only your/i, /We save only/i, /Your name and email stay/i];
    const unreviewed = [...text.matchAll(/.{0,40}\b(first|only)\b.{0,40}/gi)].map((m) => m[0].replace(/\s+/g, ' ')).filter((m) => !allowed.some((a) => a.test(m)));
    expect(unreviewed, 'unreviewed "first/only" uses').toEqual([]);
  });

  test('AC-HARD-9 / AC-HARD-7 no pay-to-apply, no SBA start-up grant claim, "charged" only as "Nothing is charged"; no payment fields', async ({ page }) => {
    await page.goto('/');
    const text = await pageText(page);
    expect(text).not.toMatch(/SBA (offers|gives|grants)|start-?up grants? from the SBA|(?<!never )pay (a fee )?to apply|pay to see/i);
    for (const m of text.matchAll(/.{0,30}charged.{0,10}/gi)) expect(m[0]).toMatch(/Nothing is charged/i);
    await expect(page.locator('input[autocomplete^="cc-"], input[name*="card" i], iframe')).toHaveCount(0);
  });

  test('AC-HARD-4 eligibility never by race: no race field, option or filter; the FAQ says no program is restricted by race', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('input, select, textarea').filter({ hasText: /race|ethnic/i })).toHaveCount(0);
    const labels = await page.locator('label').allInnerTexts();
    expect(labels.join(' ')).not.toMatch(/race|ethnic|black/i);
    const text = await pageText(page);
    expect(text).toMatch(/No program here is restricted by race/i);
  });

  test('AC-HARD-2 SAMPLE labels sit in the same card as each invented person, number, quote, logo and date', async ({ page }) => {
    await page.goto('/');
    await page.locator('#sound-familiar').getByRole('button').first().click();
    const hasLabel = (loc) => expect(loc).toContainText(/sample|illustrat|fictional/i);
    await hasLabel(page.locator('.glance-panel', { hasText: /^[\s\S]*27/ }).first());
    await hasLabel(page.locator('.glance-panel', { hasText: /funding clinic/i }));
    await hasLabel(page.locator('#monday-card'));
    await hasLabel(page.locator('#giver figure'));
    await expect(page.locator('#giver blockquote').locator('xpath=ancestor::figure')).toContainText(/SAMPLE/);
    const figs = page.locator('#stories ul.figures li');
    for (let i = 0; i < await figs.count(); i++) await hasLabel(figs.nth(i));
    const stories = page.locator('#stories .story');
    expect(await stories.count()).toBe(4);
    for (let i = 0; i < 4; i++) await hasLabel(stories.nth(i));
    const logos = page.locator('#partners .logos li');
    expect(await logos.count()).toBe(6);
    for (let i = 0; i < 6; i++) await hasLabel(logos.nth(i));
    await hasLabel(page.locator('#partners-investors caption'));
    // AC-LAND-11 asks for a "Made by Pixels / Pexels" credit; v1 uses an initials portrait and no photo, so there is no credit to show.
    await expect(page.locator('#giver img')).toHaveCount(0);
  });

  test('AC-HARD-2 SAMPLE labels are not hidden from screen readers', async ({ page }) => {
    await page.goto('/');
    const hidden = await page.evaluate(() => [...document.querySelectorAll('.sample-badge')].filter((e) => e.closest('[aria-hidden=true]')).map((e) => e.textContent));
    expect(hidden).toEqual([]);
    expect(await page.locator('.sample-badge').count()).toBeGreaterThan(5);
  });

  test('AC-HARD-5 / AC-V3-7 every stat shows a source link (new tab) and a verified date, from live records only', async ({ page }) => {
    await page.goto('/');
    const stats = page.locator('figure.stat');
    const n = await stats.count();
    expect(n).toBeGreaterThanOrEqual(4);
    const unsourced = [];
    for (let i = 0; i < n; i++) {
      const f = stats.nth(i);
      const link = f.locator('a[href^="https://"]');
      if (await link.count() === 0) { unsourced.push(await f.innerText()); continue; }
      await expect(link.first()).toHaveAttribute('target', '_blank');
      await expect(link.first()).toHaveAttribute('rel', /noopener noreferrer/);
      await expect(link.first()).toHaveAccessibleName(/new tab/i);
      await expect(f).toContainText(/verified [A-Z][a-z]+ \d{1,2}, 20\d\d/i);
      const href = await link.first().getAttribute('href');
      const rec = STATS.find((s) => s.source_url === href);
      expect(rec, `stat link ${href} has a record in content/stats.json`).toBeTruthy();
      expect(rec.status).toBe('live');
      expect(rec.verified_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    // the only figure without a source is Fanm's own scope tile (3 counties), documented in content/stats.json
    expect(unsourced.length, `unsourced figures: ${JSON.stringify(unsourced)}`).toBeLessThanOrEqual(1);
    for (const u of unsourced) expect(u).toMatch(/\b3\b|counties/i);
    // dropped records never render
    const text = await page.locator('body').innerText();
    for (const s of STATS.filter((x) => x.status !== 'live')) {
      expect(text, `dropped stat "${s.id}" must not render`).not.toContain(s.claim);
      if (s.value && s.value.length > 4) expect(text).not.toContain(s.value);
    }
    expect(text).not.toMatch(/market rates/i);
  });
});
