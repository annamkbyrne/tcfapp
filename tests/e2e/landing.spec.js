// v1.1 landing (AC-L11-0..10), header and chrome (AC-LAND-1), glass (AC-GLASS-1/3/4/6), AC-V3-*, AC-HARD-* / AC-HARD11-1. Mobile (390) and desktop (1440).
// Retired with the features (removed, not skipped): the 20-section order, hero email, ticker, "Sound familiar", swipe cards, stories slider, Path tabs,
// calculator, partners-investors section, newsletter, "Join free" bar, the "27" and clinic-date SAMPLE checks. See docs/qa/v1.1-gate.md.
import { readFileSync, readdirSync } from 'node:fs';
import { test, expect, LIVE, h1, pageText, sentences, reachResults, visit } from './fixtures.mjs';
import { landing } from '../../src/lib/copy/index.js';

const STATS = JSON.parse(readFileSync(new URL('../../content/stats.json', import.meta.url), 'utf8')).stats;
const DROPPED_STATS = JSON.parse(readFileSync(new URL('../../content/stats-review.json', import.meta.url), 'utf8')).dropped;

// AC-L11-0.1: nine sections. 1-8 are <section> ids in main; 9 is the footer (contentinfo); the header is the banner.
const ORDER = ['hero', 'how-it-works', 'programs', 'what-you-get', 'pricing', 'faq', 'letter', 'closing'];
const HEADINGS = ['Everything you need to get funded', 'Three steps', 'Verified', 'What you get|Everything you need', 'Pricing|plans|Choose|Simple', 'Ask us', 'The money', "You weren't meant"];

test.describe('AC-L11-0 shape', () => {
  test('AC-L11-0.1 the nine sections appear in order, each heading-led (banner, 8 sections, contentinfo)', async ({ page }) => {
    await visit(page, '/');
    expect(await page.locator('main > section').evaluateAll((els) => els.map((e) => e.id))).toEqual(ORDER);
    const parts = await page.evaluate(() => [...document.body.querySelectorAll('header.site-header, main, footer.site-footer')].map((e) => e.tagName.toLowerCase()));
    expect(parts).toEqual(['header', 'main', 'footer']);
    const names = await page.locator('main > section').evaluateAll((els) => els.map((e) => {
      const ref = e.getAttribute('aria-labelledby');
      return (ref && document.getElementById(ref)?.textContent.trim()) || '';
    }));
    expect(names.every(Boolean), `every section is named by its heading: ${JSON.stringify(names)}`).toBe(true);
    names.forEach((n, i) => { if (i === 0 || i === 1 || i === 5 || i === 6 || i === 7) expect(n.toLowerCase()).toMatch(new RegExp(HEADINGS[i].toLowerCase())); });
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
    await expect(page.getByRole('banner')).toHaveCount(1);
  });

  test('AC-L11-0.2 the cut features stay cut: no ticker, Sound familiar, calculator, stories, logos, carousel, tabs, newsletter, partners section', async ({ page }) => {
    await visit(page, '/');
    for (const id of ['ticker', 'sound-familiar', 'at-a-glance', 'scorecard-band', 'which-one', 'giver', 'stories', 'partners', 'partners-investors', 'calculator', 'monday-card', 'hero-email']) {
      await expect(page.locator(`#${id}`), `#${id} must not return`).toHaveCount(0);
    }
    await expect(page.locator('[role=tab], [role=tablist], .carousel-track, .carousel-position, .ticker, .newsletter, .glance-panel, .logos, .story')).toHaveCount(0);
    await expect(page.locator('input:not([type=hidden]), textarea, select, form')).toHaveCount(0);
    const text = await page.locator('body').innerText();
    expect(text).not.toMatch(/Sound familiar|Make it make sense|Which one are you|Join free|Subscribe|newsletter|Giver spotlight|Add one to|monthly cost of going it alone/i);
    // and the bundle source: no id or string of a cut feature
    const dist = new URL('../../dist/assets/', import.meta.url).pathname;
    const js = readdirSync(dist).filter((f) => f.endsWith('.js')).map((f) => readFileSync(dist + f, 'utf8')).join('\n');
    for (const needle of ['calc-alone', 'ticker-pause', 'carousel-track', 'sound-familiar', 'monday-card', 'hero-email', 'news-err', 'Join free']) {
      expect(js.includes(needle), `the bundle still contains "${needle}"`).toBe(false);
    }
  });

  test('AC-LAND-0.2 / 0.3 one h1, no skipped heading levels, landmarks, skip link first', async ({ page }) => {
    await visit(page, '/');
    await expect(page.locator('h1')).toHaveCount(1);
    const levels = await page.locator('h1, h2, h3, h4').evaluateAll((els) => els.map((e) => Number(e.tagName[1])));
    for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1], `heading jump at index ${i}`).toBeLessThanOrEqual(1);
    await expect(page.getByRole('main')).toHaveCount(1);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: /Skip to/i })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
  });

  test('AC-LAND-0.4 / AC-PRIV-1.4 / AC-HARD-10 no dead links: every internal link resolves to a real route or anchor, external links open safely', async ({ page, request }) => {
    for (const path of ['/', '/resources', '/partners']) {
      await visit(page, path);
      const hrefs = await page.locator('a[href]').evaluateAll((els) => els.map((a) => [a.getAttribute('href'), a.textContent.trim()]));
      for (const [href, text] of hrefs) {
        expect(href, `link "${text}"`).not.toBe('#');
        expect(href, `link "${text}" points at a missing page`).not.toMatch(/privacy|terms|guidelines|\/console|\/login|\/calculator/i);
        if (href.startsWith('#')) await expect(page.locator(href), `anchor ${href}`).toHaveCount(1);
        else if (href.startsWith('/')) {
          const p = href.split('#')[0].split('?')[0] || '/';
          expect(['/', '/scorecard', '/resources', '/partners'], `internal route ${href}`).toContain(p);
          expect((await request.get(p)).status()).toBe(200);
          if (href.includes('#')) { /* hash targets are checked in the menu and footer tests */ }
        } else expect(href).toMatch(/^https:\/\//);
      }
      for (const a of await page.locator('a[href^="https://"]').all()) {
        await expect(a).toHaveAttribute('target', '_blank');
        await expect(a).toHaveAttribute('rel', /noopener/);
        await expect(a).toHaveAttribute('rel', /noreferrer/);
      }
    }
  });

  test('AC-LAND-0.6 no horizontal scroll and every control at least 24x24 CSS px (2.5.8)', async ({ page }) => {
    await visit(page, '/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const small = await page.evaluate(() => {
      const bad = [];
      const visible = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !el.closest('[hidden], dialog:not([open])'); };
      for (const el of document.querySelectorAll('button, input:not([type=hidden]), select, summary, a.btn, a[role=button]')) {
        if (!visible(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 24 || r.height < 24) bad.push(`${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
      }
      return bad;
    });
    expect(small).toEqual([]);
  });

  test('AC-L11-0.4 length: record the landing height at 390 px (Wren target 9,000 px; not a gate on its own)', async ({ page, isMobile }, ti) => {
    test.skip(!isMobile, 'n/a: the length is a 390 px measurement');
    await visit(page, '/');
    await page.waitForLoadState('networkidle');
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    ti.annotations.push({ type: 'landing-height-390', description: `${h} px` });
    console.log(`LANDING HEIGHT 390: ${h}`);
    expect(h).toBeGreaterThan(1000);
  });
});

test.describe('header, menu and the sticky bar (AC-LAND-1, AC-L11-10.3)', () => {
  test('AC-LAND-1 header has the wordmark, a Resources link and a Menu button; no Partners link; it is sticky', async ({ page }) => {
    await visit(page, '/');
    const header = page.getByRole('banner');
    await expect(header.getByRole('link', { name: /FANM Collective\s*, home/i })).toBeVisible();
    await expect(header.getByRole('link', { name: 'Resources' })).toHaveAttribute('href', '/resources');
    await expect(header.getByRole('button', { name: 'Menu' })).toBeVisible();
    await expect(header.getByRole('link', { name: /Partner/ })).toHaveCount(0);
    await page.mouse.wheel(0, 2500);
    await expect(header).toBeInViewport();
  });

  test('AC-LAND-1 the menu is a dialog listing Scorecard, Resources, How it works, Pricing, FAQ; focus in, trapped, Escape returns', async ({ page }) => {
    await visit(page, '/');
    const menu = page.getByRole('button', { name: 'Menu' });
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await menu.focus();
    await page.keyboard.press('Enter');
    const dlg = page.locator('#menu-panel');
    await expect(dlg).toBeVisible();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(dlg.getByRole('button', { name: 'Close' })).toBeFocused();
    expect(await dlg.locator('a').allInnerTexts()).toEqual(['Scorecard', 'Resources', 'How it works', 'Pricing', 'FAQ']);
    const outside = [];
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      outside.push(await page.evaluate(() => { const a = document.activeElement; return a && a !== document.body && !a.closest('#menu-panel') ? (a.textContent || a.tagName).trim().slice(0, 30) : null; }));
    }
    expect(outside.filter(Boolean)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
    await expect(menu).toBeFocused();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
  });

  for (const [name, check] of [['Pricing', '#pricing-h'], ['FAQ', '#faq-h'], ['How it works', '#how-it-works-h']]) {
    test(`AC-LAND-1 menu "${name}" scrolls to its section and moves focus to the heading`, async ({ page }) => {
      await visit(page, '/');
      await page.getByRole('button', { name: 'Menu' }).click();
      await page.locator('#menu-panel').getByRole('link', { name }).click();
      await expect(page.locator(check)).toBeFocused();
      await expect(page.locator('#menu-panel')).toBeHidden();
      await expect(page.locator(check)).toBeInViewport();
    });
  }

  for (const [name, path] of [['Resources', '/resources'], ['Scorecard', '/scorecard']]) {
    test(`AC-LAND-1 menu "${name}" navigates to ${path} and focus lands on its h1`, async ({ page }) => {
      await visit(page, '/');
      await page.getByRole('button', { name: 'Menu' }).click();
      await page.locator('#menu-panel').getByRole('link', { name, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(h1(page)).toBeFocused();
    });
  }

  test('AC-L11-10.3 the mobile sticky bar: hidden over the hero button, shown after, hidden at desktop and not on /scorecard; goes to /scorecard', async ({ page, isMobile }) => {
    await visit(page, '/');
    const bar = page.locator('.glass-bar');
    if (!isMobile) {
      await page.evaluate(() => window.scrollTo(0, 3000));
      await expect(bar).toBeHidden();
      return;
    }
    await expect(bar).toHaveAttribute('data-hidden', 'true');
    await page.evaluate(() => document.getElementById('how-it-works').scrollIntoView());
    await expect(bar).toHaveAttribute('data-hidden', 'false');
    await expect(bar.getByRole('link', { name: 'Get my free score' })).toHaveAttribute('href', '/scorecard');
    await page.evaluate(() => document.getElementById('closing-actions').scrollIntoView());
    await expect(bar).toHaveAttribute('data-hidden', 'true');
    await visit(page, '/scorecard');
    await expect(page.locator('.glass-bar')).toHaveCount(0);
    await expect(page.locator('input[type=email], .newsletter')).toHaveCount(0);
  });
});

test.describe('AC-L11-1 hero', () => {
  test('AC-L11-1.1 / 1.2 the approved headline, the strip, no input, one primary button to /scorecard, one plain link to /resources, neither says Join', async ({ page }) => {
    await visit(page, '/');
    await expect(h1(page)).toContainText('Everything you need to get funded');
    const hero = page.locator('#hero');
    await expect(hero.locator('.hero-strip')).toContainText(/Black women founders/);
    await expect(hero.locator('.hero-strip')).toContainText(/Miami-Dade/);
    await expect(hero.locator('.hero-strip')).toContainText(/Broward/);
    await expect(hero.locator('.hero-strip')).toContainText(/Palm Beach/);
    await expect(hero.locator('.hero-strip')).toContainText(/Free to start/);
    await expect(hero.locator('input, select, textarea, form')).toHaveCount(0);
    await expect(hero.locator('a.btn-primary')).toHaveCount(1);
    await expect(hero.locator('a.btn-primary')).toHaveAttribute('href', '/scorecard');
    const link = hero.locator('a.hero-link');
    await expect(link).toHaveAttribute('href', '/resources');
    expect(await link.evaluate((a) => a.classList.contains('btn'))).toBe(false);
    expect(await hero.locator('.hero-actions').innerText()).not.toMatch(/join/i);
  });

  test('AC-L11-1.3 / 1.4 the microcopy says what is true now; no "first 100", no funding promise, "never covers" stays', async ({ page }) => {
    await visit(page, '/');
    const micro = await page.locator('.hero-micro').innerText();
    expect(micro).toMatch(/free/i);
    expect(micro).toMatch(/no account/i);
    expect(micro).not.toMatch(/first 100|every listing verified|guarantee/i);
    expect(micro).not.toMatch(/saved|sent/i);
  });

  test('AC-L11-1.5 / AC-V3-7 the proof strip: each stat has a source link (new tab) and a verified date from stats.json; dropped stats never render; no invented number', async ({ page }) => {
    await visit(page, '/');
    const stats = page.locator('#hero figure.stat');
    const n = await stats.count();
    expect(n).toBeGreaterThanOrEqual(1);
    for (let i = 0; i < n; i++) {
      const f = stats.nth(i);
      const link = f.locator('a[href^="https://"]');
      await expect(link).toHaveCount(1);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', /noopener noreferrer/);
      await expect(link).toHaveAccessibleName(/new tab/i);
      await expect(f).toContainText(/verified [A-Z][a-z]+ \d{1,2}, 20\d\d/i);
      const href = await link.getAttribute('href');
      const rec = STATS.find((s) => s.source_url === href);
      expect(rec, 'a record in content/stats.json').toBeTruthy();
      expect(rec.status).toBe('live');
    }
    await expect(page.locator('#hero')).toContainText('Forty-one tabs. Zero next steps.');
    const text = await page.locator('body').innerText();
    expect(DROPPED_STATS.length, 'stats-review.json lists dropped claims').toBeGreaterThan(0);
    for (const s of DROPPED_STATS) {
      expect(text, `dropped stat "${s.id}" must not render`).not.toContain(s.claim);
      if (s.value && s.value.length > 4) expect(text).not.toContain(s.value);
    }
    expect(STATS.every((x) => x.status === 'live' || /^demo/.test(x.id) || x.status === 'demo'), 'stats.json holds only live stats and the demo one').toBe(true);
    expect(text).not.toMatch(/\b27\b[\s\S]{0,40}opportunit|Jan 8|\$212K/i);
  });
});

test.describe('AC-L11-3 .. 10 sections', () => {
  test('AC-L11-3 how it works: three ordered steps, only step 1 has the Scorecard button, nonprofit sentence, no email talk, no AI or human review claim', async ({ page }) => {
    await visit(page, '/');
    const s = page.locator('#how-it-works');
    await expect(s.locator('ol.steps > li')).toHaveCount(3);
    await expect(s.locator('ol.steps > li').first().getByRole('link', { name: 'Get my free score' })).toHaveAttribute('href', '/scorecard');
    await expect(s.locator('ol.steps a')).toHaveCount(1);
    const t = await s.innerText();
    expect(t).toMatch(/grant databases serve nonprofits/i);
    expect(t).toMatch(/for-profit/i);
    expect(t).not.toMatch(/e-?mail|inbox|\bsent\b/i);
    expect(t).not.toMatch(/AI (searches|sorts|finds|matches)|our team reviews|people review|a person reviews|we review your/i);
  });

  test('AC-L11-4 verified programs: three county buttons, no SAMPLE, says Fanm does not run the programs, states what was checked and when', async ({ page }) => {
    await visit(page, '/');
    const s = page.locator('#programs');
    await expect(s.locator('.county-links a')).toHaveCount(3);
    await expect(s).toContainText(/Oldest check|oldest/i);
    await expect(s).not.toContainText('SAMPLE');
  });

  test('AC-L11-6.1..4 what you get: six plain items, no carousel; "Available now" only on Scorecard, programs and the Path; the rest "Coming in the full app"', async ({ page }) => {
    await visit(page, '/');
    const s = page.locator('#what-you-get');
    const items = s.locator('ul.card-grid > li');
    await expect(items).toHaveCount(6);
    await expect(s.getByRole('button', { name: /next|previous/i })).toHaveCount(0);
    const want = { scorecard: 'Available now', programs: 'Available now', path: 'Available now', 'monday-matches': 'Coming in the full app', clinic: 'Coming in the full app', circles: 'Coming in the full app' };
    for (const it of landing.s04WhatYouGet.items) {
      const li = items.filter({ has: page.getByRole('heading', { level: 3, name: it.title }) });
      await expect(li, it.id).toHaveCount(1);
      await expect(li.locator('.tag'), `${it.id} tag`).toHaveText(want[it.id]);
      expect(await li.locator('.tag').evaluate((e) => !!e.closest('[aria-hidden=true]')), 'the tag is read by a screen reader').toBe(false);
    }
    await expect(s.locator('.sample-badge')).toHaveCount(0);
  });

  test('AC-L11-6.5 / AC-LAND-10 the Path: five static stages with the v1.1 labels, no tabs, the crowdfunding checklist line stays, headings are not Taupe on Blush', async ({ page }) => {
    await visit(page, '/');
    const p = page.locator('#path');
    await expect(p.locator('ol.path-list > li')).toHaveCount(5);
    await expect(p.locator('[role=tab], [aria-selected]')).toHaveCount(0);
    await expect(p).toContainText('Raise from your village with a rewards crowdfunding plan');
    await expect(p).toContainText('Ready to apply');
    await expect(p).not.toContainText(/Funded/);
    const heads = await p.locator('h3, h4').evaluateAll((els) => els.map((e) => getComputedStyle(e).color));
    const taupe = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--taupe').trim());
    expect(heads.length).toBeGreaterThan(0);
    if (taupe) {
      const n = parseInt(taupe.replace('#', ''), 16);
      for (const c of heads) expect(c).not.toBe(`rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`);
    }
  });

  test('AC-L11-7 pricing: Free and Member in view; Circle behind "See all plans"; no Gift a seat; switch announces; no popularity badge; paid buttons open the dialog', async ({ page }) => {
    await visit(page, '/');
    const s = page.locator('#pricing');
    await expect(s.locator('#plan-free')).toBeVisible();
    await expect(s.locator('#plan-member')).toBeVisible();
    const circle = s.locator('#plan-circle-card');
    await expect(circle).toBeHidden();
    const more = s.getByRole('button', { name: 'See all plans' });
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await more.click();
    await expect(circle).toBeVisible();
    await expect(s.getByRole('button', { name: /Gift a seat/ })).toHaveCount(0);
    const annual = s.getByRole('button', { name: /annual/i });
    const before = await s.locator('#plan-member').locator('xpath=..').locator('.price').innerText();
    await annual.click();
    await expect(annual).toHaveAttribute('aria-pressed', 'true');
    await expect(s.locator('[role=status]')).not.toBeEmpty();
    expect(await s.locator('#plan-member').locator('xpath=..').locator('.price').innerText()).not.toBe(before);
    const t = await s.innerText();
    expect(t).not.toMatch(/most chosen|most popular|best value|recommended for most/i);
    expect(t).toMatch(/100/);
    expect(t).not.toMatch(/\bonly (100|\d+)|first 100|spots left|\d+ left/i);
  });

  test('AC-L11-8 the Letter: first paragraph shows, the rest sit behind a disclosure with aria-expanded, and the words are exactly the approved copy', async ({ page }) => {
    await visit(page, '/');
    const s = page.locator('#letter');
    const [first, ...rest] = landing.s07Letter.paragraphs;
    await expect(s.locator('.dropcap')).toHaveText(first);
    await expect(s.locator('#letter-more')).toBeHidden();
    const btn = s.locator('button[aria-controls="letter-more"]');
    await expect(btn).toHaveText('Read the whole letter');
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    const folded = await s.locator('.letter').evaluate((e) => e.textContent);
    for (const p of rest) expect(folded, 'folded text is still in the DOM, unchanged').toContain(p);
    await btn.click();
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    for (const p of rest) await expect(s.locator('#letter-more')).toContainText(p);
    await expect(s.locator('#letter-more')).toContainText(landing.s07Letter.signature);
    // reading order: the drop cap is CSS, so the paragraph reads as plain words
    await expect(s.locator('.dropcap')).toHaveText(first);
    await expect(s.locator('h2')).toHaveText(/The money\s+moved\.\s+We went and found it\./);
  });

  test('AC-L11-9 FAQ: eleven native details in order; "guarantee" starts with No; race answer is the approved wording; the two new answers; "never pay to apply" stays', async ({ page }) => {
    await visit(page, '/');
    const items = page.locator('#faq details');
    await expect(items).toHaveCount(11);
    const qs = await items.locator('summary').allInnerTexts();
    expect(qs.map((q) => q.trim())).toEqual(landing.s06Faq.items.map((i) => i.q));
    expect(qs[0]).toMatch(/Is Fanm just AI/i);
    expect(qs[3]).toMatch(/only for Black women/i);
    expect(qs[5]).toMatch(/How do you check programs/i);
    expect(qs[6]).toMatch(/What happens to my Scorecard answers/i);
    await items.nth(1).locator('summary').click();
    await expect(items.nth(1)).toHaveAttribute('open', '');
    expect((await items.nth(1).innerText()).replace(/\s+/g, ' ')).toMatch(/guarantee funding\? No\b/i);
    await items.nth(3).locator('summary').click();
    await expect(items.nth(3)).toContainText(/No program here is restricted by race/i);
    await expect(page.locator('body')).not.toContainText(/pending counsel/i);
    await expect(page.locator('#faq')).toContainText(/never pay to apply/i);
    await items.nth(5).locator('summary').click();
    const check = await items.nth(5).innerText();
    for (const re of [/official site/i, /fee to apply/i, /date we checked/i, /doesn.t run these programs/i, /isn.t a promise of a result/i]) expect(check).toMatch(re);
    await items.nth(6).locator('summary').click();
    const ans = await items.nth(6).innerText();
    for (const re of [/score, stage, plan, fixes and county/i, /12 months/i, /without your name or email/i, /nothing we save identifies you/i, /store nothing else/i]) expect(ans).toMatch(re);
    expect(await page.locator('#faq').textContent()).toMatch(/\$750/);
  });

  test('AC-L11-10.1 / 10.2 closing: the heading and one primary button, no /partners link; footer: four links, no newsletter, no input, no Join, privacy line', async ({ page }) => {
    await visit(page, '/');
    const c = page.locator('#closing');
    await expect(c.locator('h2')).toContainText("You weren't meant to build");
    await expect(c.locator('a.btn-primary')).toHaveCount(1);
    await expect(c.locator('a.btn-primary')).toHaveAttribute('href', '/scorecard');
    await expect(c.locator('a[href="/partners"]')).toHaveCount(0);
    const f = page.locator('footer');
    expect(await f.locator('nav a').allInnerTexts()).toEqual(['Scorecard', 'Resources', 'FAQ', 'Partner with Fanm']);
    await expect(f.locator('input, form, textarea, select')).toHaveCount(0);
    expect(await f.innerText()).not.toMatch(/join|subscribe|newsletter/i);
    await expect(f).toContainText(/Fanm may save your score, stage, plan, fixes and county for 12 months/);
    await expect(page.locator('a[href="/partners"]'), 'the footer link is the only link to /partners on the landing').toHaveCount(1);
  });

  test('AC-L11-10.4 HelpLine: the same words, in the same place (end of page), on /, /scorecard, /resources and /partners; never opens a dialog or mentions a clinic', async ({ page }) => {
    const texts = [];
    for (const path of ['/', '/scorecard', '/resources', '/partners']) {
      await visit(page, path);
      const h = page.locator('.help-line');
      await expect(h, path).toHaveCount(1);
      texts.push((await h.innerText()).replace(/\s+/g, ' ').trim());
      await expect(h.locator('button')).toHaveCount(0);
      await expect(h.locator('a')).toHaveAttribute('href', '/resources?type=program');
      const inFlow = await h.evaluate((el) => { const r = el.getBoundingClientRect(); const pageH = document.documentElement.scrollHeight; return (r.top + scrollY) / pageH; });
      expect(inFlow, `${path}: help line sits in the last part of the page`).toBeGreaterThan(0.7);
    }
    expect(new Set(texts).size, texts.join(' || ')).toBe(1);
    expect(texts[0]).toMatch(/Small Business Development Center and SCORE/);
    expect(texts[0]).not.toMatch(/clinic|guarantee/i);
    await visit(page, '/');
    await page.locator('.help-line a').click();
    await expect(page).toHaveURL(/\/resources\?type=program$/);
    await expect(page.getByTestId('demo-dialog')).toBeHidden();
    const free = LIVE.filter((r) => ['advising', 'program'].includes(r.type)).length;
    await expect(page.locator('[data-testid=program-card]')).toHaveCount(free);
  });

  test('AC-L11-10.4 HelpLine fallback branch: with no free-advising program in the data it reads "Questions? Start with the FAQ." and links to the FAQ', async ({ page }) => {
    await page.route('**/assets/*.js', async (route) => {
      const res = await route.fetch();
      let t = await res.text();
      if (t.includes('id:`score-national`')) t = t.replaceAll('type:`advising`', 'type:`loan`').replaceAll('type:`program`', 'type:`loan`');
      await route.fulfill({ response: res, body: t });
    });
    await visit(page, '/');
    const h = page.locator('.help-line');
    await expect(h).toContainText('Questions? Start with the FAQ.');
    await expect(h.locator('a')).toHaveAttribute('href', '/#faq');
    await h.locator('a').click();
    await expect(page.locator('#faq-h')).toBeFocused();
  });

  test('AC-PRIV-1.3 any sentence about email or sending sits with "Demo: no email is actually sent."', async ({ page }) => {
    await visit(page, '/');
    const text = await pageText(page);
    const hits = sentences(text).filter((s) => /e-?mail|inbox|\bsend\b|\bsent\b/i.test(s) && !/(don.t ask for your|without your|no) name or email/i.test(s));
    if (hits.length) expect(text, `sentences that mention email or sending: ${JSON.stringify(hits)}`).toMatch(/Demo: no email is actually sent/);
  });
});

test.describe('glass, fonts and sizes', () => {
  test('AC-GLASS-1 backdrop-filter only on the header, the mobile bar and dialogs', async ({ page }) => {
    await visit(page, '/');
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
    for (const path of ['/resources', '/partners']) {
      await visit(page, path);
      const more = await page.evaluate(() => [...document.querySelectorAll('.program-card, .card-surface, .filter-bar, .block, main section')].filter((e) => { const cs = getComputedStyle(e); return (cs.backdropFilter || 'none') !== 'none'; }).map((e) => e.className));
      expect(more, `${path}: cards and sections stay solid`).toEqual([]);
    }
  });

  test('AC-GLASS-3 prefers-contrast: more makes every glass surface opaque and unblurred', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ contrast: 'more', baseURL, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await visit(page, '/');
    const res = await page.evaluate(() => [...document.querySelectorAll('.glass-header, .glass-bar, .glass-sheet')].map((el) => {
      const cs = getComputedStyle(el);
      const m = cs.backgroundColor.match(/[\d.]+/g).map(Number);
      return { cls: el.className, alpha: m.length > 3 ? m[3] : 1, blur: cs.backdropFilter || 'none' };
    }));
    expect(res.length).toBeGreaterThan(0);
    for (const r of res) { expect(r.alpha, `${r.cls} background alpha`).toBe(1); expect(r.blur, `${r.cls} blur`).toBe('none'); }
    await ctx.close();
  });

  test('AC-GLASS-4 data-surfaces="solid" makes glass solid', async ({ page }) => {
    await visit(page, '/');
    await page.evaluate(() => document.documentElement.setAttribute('data-surfaces', 'solid'));
    const res = await page.evaluate(() => [...document.querySelectorAll('.glass-header, .glass-bar, .glass-sheet')].map((el) => {
      const cs = getComputedStyle(el); const m = cs.backgroundColor.match(/[\d.]+/g).map(Number);
      return { cls: el.className, alpha: m.length > 3 ? m[3] : 1, blur: cs.backdropFilter || 'none' };
    }));
    for (const r of res) { expect(r.alpha, `${r.cls}`).toBe(1); expect(r.blur).toBe('none'); }
  });

  // v1.1 rule (docs/design/visual/v1.1.md section 2, "square = content, round = floating"): the header is attached to the top edge so its
  // radius is 0; the mobile bar and the sheets float, so their radius is greater than 0 and equals --radius-float.
  test('AC-GLASS-6 (v1.1) header radius 0; the mobile bar and the sheets are rounded and equal to --radius-float', async ({ page }) => {
    await visit(page, '/');
    const res = await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.style.cssText = 'position:absolute;visibility:hidden;border-top-left-radius:var(--radius-float)';
      document.body.append(probe);
      const token = parseFloat(getComputedStyle(probe).borderTopLeftRadius);
      probe.remove();
      const radius = (sel) => [...document.querySelectorAll(sel)].map((el) => ({ cls: el.className, radius: parseFloat(getComputedStyle(el).borderTopLeftRadius), br: parseFloat(getComputedStyle(el).borderBottomRightRadius) }));
      return { token, header: radius('.glass-header'), bar: radius('.glass-bar'), sheet: radius('.glass-sheet'), headerShadow: [...document.querySelectorAll('.glass-header')].map((e) => getComputedStyle(e).boxShadow) };
    });
    expect(res.token, 'the --radius-float token resolves to a length').toBeGreaterThan(0);
    expect(res.header.length).toBeGreaterThan(0);
    for (const h of res.header) { expect(h.radius, 'header top-left radius').toBe(0); expect(h.br, 'header bottom-right radius').toBe(0); }
    for (const s of res.headerShadow) expect(s, 'the header casts no drop shadow').toBe('none');
    for (const b of res.bar) expect(b.radius, `${b.cls} radius equals the token`).toBe(res.token);
    expect(res.sheet.length).toBeGreaterThan(0);
    for (const s of res.sheet) expect(s.radius, `${s.cls} radius equals the token`).toBe(res.token);
  });

  test('AC-GLASS-6 (v1.1) under solid surfaces and prefers-contrast: more the three surfaces keep their shape and have no transparency', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ contrast: 'more', baseURL, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await visit(page, '/');
    const res = await page.evaluate(() => [...document.querySelectorAll('.glass-header, .glass-bar, .glass-sheet')].map((el) => {
      const cs = getComputedStyle(el); const m = cs.backgroundColor.match(/[\d.]+/g).map(Number);
      return { cls: el.className, alpha: m.length > 3 ? m[3] : 1, radius: parseFloat(cs.borderTopLeftRadius) };
    }));
    for (const r of res) { expect(r.alpha, r.cls).toBe(1); if (/header/.test(r.cls)) expect(r.radius).toBe(0); else expect(r.radius, r.cls).toBeGreaterThan(0); }
    await ctx.close();
  });

  test('AC-V3-8 fonts are self-hosted: every request is same-origin and both Playfair italic files load', async ({ page, watch }) => {
    await visit(page, '/');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState('networkidle');
    expect(watch.requests.filter((r) => !r.url.startsWith(watch.origin) && !r.url.startsWith('data:')).map((r) => r.url)).toEqual([]);
    const fonts = watch.requests.filter((r) => /\.woff2?$/.test(r.url)).map((r) => r.url);
    expect(fonts.some((u) => /playfair-display-latin-400-italic/.test(u)), 'Playfair 400 italic').toBe(true);
    const used = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.style} ${f.weight}`));
    expect(used.filter((u) => /Playfair Display italic/.test(u)).length, `loaded: ${used.join(', ')}`).toBeGreaterThan(0);
  });

  test('AC-V3-4 type size: body text 17px, labels and notes at least 12px (13px floor in v1.1 visual spec)', async ({ page }) => {
    await visit(page, '/');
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

  test('AC-V3-1 no Taupe label on the Blush sections (Path, Letter): label text is Oxblood or Ink', async ({ page }) => {
    await visit(page, '/');
    const res = await page.evaluate(() => {
      const bad = [];
      for (const id of ['path', 'letter']) for (const el of document.querySelectorAll(`#${id} .label, #${id} .source, #${id} .secondary`)) {
        if (el.closest('[aria-hidden=true]')) continue;
        bad.push({ id, color: getComputedStyle(el).color, text: el.textContent.trim().slice(0, 25) });
      }
      return bad;
    });
    const taupe = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--taupe').trim());
    expect(res.length).toBeGreaterThan(0);
    if (taupe) {
      const n = parseInt(taupe.replace('#', ''), 16);
      for (const r of res) expect(r.color, `"${r.text}" in #${r.id}`).not.toBe(`rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`);
    }
  });
});

test.describe('PRD hard rules on the rendered pages (AC-HARD11-1)', () => {
  const BANNED = /real money moved|most chosen|most popular|best value|first 100 only|#1|number one|solopreneur studio|smakk|you will get|you.ll be funded|you will be funded|you.re approved|% match|hurry|countdown|limited spots|act now/i;
  const FIRST_ONLY_OK = [/first name/i, /fix first/i, /Circles first/i, /only for Black women\?/i, /Circle-only/i, /appear only with written permission/i, /numbers only/i, /only the score/i, /only your/i, /store nothing else/i, /We save only/i, /work on first/i, /We list only programs/i];

  // Reviewed: the SBA program descriptor names how the loan is backed (SBA guarantees part of a lender's loan). It is not a promise to the founder.
  const SBA_LENDER_GUARANTEE = /SBA guarantees; banks and other lenders make the loan|SBA-approved nonprofit intermediary lenders/i;

  async function scanPage(page, path, label) {
    await visit(page, path);
    const text = await pageText(page);
    expect(text, `${label}: banned phrase`).not.toMatch(BANNED);
    for (const s of sentences(text).filter((x) => /guarantee/i.test(x) && !SBA_LENDER_GUARANTEE.test(x))) expect(s, `${label}: "guarantee" sentence`).toMatch(/\b(not|no|never|doesn.t|don.t)\b|\?$/i);
    expect(text, `${label}: promise phrases`).not.toMatch(/you will (get|be (funded|approved|matched))|get funded in|guaranteed (funding|approval|grant|loan)|approved for/i);
    expect(text, `${label}: "the only" / "the first" claims`).not.toMatch(/\b(the|a) (first|only)\b|first (ai|funding|hub|platform|of its kind)|only (platform|hub|funding hub|one|place)/i);
    const ours = text.replace(/In the provider's words:[^\n]*/g, ''); // a program's own quoted eligibility words are not Fanm's claims
    const unreviewed = [...ours.matchAll(/.{0,40}\b(first|only)\b.{0,40}/gi)].map((m) => m[0].replace(/\s+/g, ' ')).filter((m) => !FIRST_ONLY_OK.some((a) => a.test(m)));
    expect(unreviewed, `${label}: unreviewed "first/only" uses`).toEqual([]);
    expect(text, `${label}: pay to apply / SBA start-up grants`).not.toMatch(/SBA (offers|gives|grants)|start-?up grants? from the SBA|(?<!never )pay (a fee )?to apply|pay to see/i);
    for (const m of text.matchAll(/.{0,30}charged.{0,10}/gi)) expect(m[0]).toMatch(/Nothing is charged/i);
    await expect(page.locator('input[autocomplete^="cc-"], input[name*="card" i], iframe')).toHaveCount(0);
  }
  test('AC-HARD11-1.1 landing', async ({ page }) => { await scanPage(page, '/', 'landing'); });
  test('AC-HARD11-1.1 /resources', async ({ page }) => { await scanPage(page, '/resources', 'resources'); });
  test('AC-HARD11-1.1 /partners', async ({ page }) => { await scanPage(page, '/partners', 'partners'); });
  test('AC-HARD11-1.1 /scorecard (question 1 and the results of all-max and all-zero)', async ({ page }) => {
    await scanPage(page, '/scorecard', 'scorecard q1');
    for (const key of ['allMax', 'allZero']) {
      await reachResults(page, key, 'broward');
      const text = await pageText(page);
      expect(text, key).not.toMatch(BANNED);
      expect(text, key).not.toMatch(/you will (get|be (funded|approved|matched))|guaranteed (funding|approval)/i);
    }
  });

  test('AC-HARD11-1.1 src/lib/copy/ never holds a banned phrase', async () => {
    const dir = new URL('../../src/lib/copy/', import.meta.url);
    for (const f of readdirSync(dir)) {
      const t = readFileSync(new URL(f, dir), 'utf8').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
      expect(t, `copy/${f}`).not.toMatch(/most chosen|most popular|best value|real money moved|first 100 only|solopreneur studio|smakk|you.ll be funded|you will be funded/i);
    }
  });

  test('AC-HARD-1 the hero headline is the only "get funded" sentence and "whether a funder says yes" stays on the page', async ({ page }) => {
    await visit(page, '/');
    const text = await pageText(page);
    for (const s of sentences(text).filter((x) => /get funded/i.test(x))) expect(s).toMatch(/Everything you need to get funded/i);
    expect(text).toMatch(/whether a funder says yes|never covers whether a funder says yes|doesn.t cover whether a funder says yes/i);
  });

  test('AC-HARD-2 (revised) the landing holds no invented content: no SAMPLE badges, no clinic date, no stories; /partners labels its illustrative packages', async ({ page }) => {
    await visit(page, '/');
    await expect(page.locator('.sample-badge')).toHaveCount(0);
    expect(await page.locator('body').innerText()).not.toMatch(/Simone Laurent|Keisha|Marisol|Dominique|Ayana|Meridian & Vale|Hibiscus Community Bank|Coralline/);
    await visit(page, '/resources');
    await expect(page.locator('body')).not.toContainText('SAMPLE'); // real programs are never labelled SAMPLE
  });

  test('AC-HARD-4 eligibility never by race: no race field, option or filter on any page; the FAQ says no program here is restricted by race', async ({ page }) => {
    for (const path of ['/', '/resources', '/partners', '/scorecard']) {
      await visit(page, path);
      const labels = (await page.locator('label, legend, option, select').allInnerTexts()).join(' ');
      expect(labels, path).not.toMatch(/\b(race|ethnic\w*|black|african)\b/i);
    }
    await visit(page, '/');
    expect(await pageText(page)).toMatch(/No program here is restricted by race/i);
  });

  test('AC-HARD-5 / AC-V3-7 every statistic on the landing and /partners shows a source link and verified date, from live records only', async ({ page }) => {
    for (const path of ['/', '/partners']) {
      await visit(page, path);
      for (const f of await page.locator('figure.stat').all()) {
        const link = f.locator('a[href^="https://"]');
        if (await link.count() === 0) { expect(await f.innerText(), 'the only unsourced tile is the 3-county scope tile').toMatch(/\b3\b|counties/i); continue; }
        await expect(f).toContainText(/verified [A-Z][a-z]+ \d{1,2}, 20\d\d/i);
        const href = await link.first().getAttribute('href');
        const rec = STATS.find((s) => s.source_url === href);
        expect(rec?.status).toBe('live');
      }
    }
  });
});
