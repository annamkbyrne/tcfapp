// AC-PWA-1..8, AC-V3-8 (fonts offline). Service workers are ALLOWED here (they are blocked in every other spec).
// Chromium only: Playwright cannot run service workers in WebKit, so iPhone offline is a manual device test (docs/qa/v1-gate.md).
import { test, expect, ANSWERS, LIVE, h1, startScorecard, answerByPointer, chooseCounty } from './fixtures.mjs';

test.use({ serviceWorkers: 'allow' });

async function swReady(page) {
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    if (reg.active?.state !== 'activated') await new Promise((r) => reg.active.addEventListener('statechange', () => reg.active.state === 'activated' && r()));
  });
  // first load: the worker claims the page on activate; wait until it controls us
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15_000 });
}

test.describe('manifest and install metadata', () => {
  test('AC-PWA-1 manifest has the required members, valid colours, and every icon returns an image', async ({ page, request }) => {
    await page.goto('/');
    const href = await page.locator('link[rel=manifest]').getAttribute('href');
    expect(href).toBe('/manifest.webmanifest');
    const m = await (await request.get(href)).json();
    expect(m.name).toBe('The Fanm Collective');
    expect(m.short_name).toBeTruthy();
    expect(m.short_name.length).toBeLessThanOrEqual(12);
    expect(new URL(m.start_url, 'http://x').pathname).toBe('/');
    expect(m.scope).toBe('/');
    expect(m.display).toBe('standalone');
    expect(m.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(m.background_color).toMatch(/^#[0-9a-f]{6}$/i);
    const sizes = m.icons.map((i) => `${i.sizes}:${i.purpose}`);
    expect(sizes).toContain('192x192:any');
    expect(sizes).toContain('512x512:any');
    expect(sizes).toContain('512x512:maskable');
    for (const icon of m.icons) {
      const r = await request.get(icon.src);
      expect(r.status(), icon.src).toBe(200);
      expect(r.headers()['content-type']).toMatch(/^image\/png/);
    }
  });

  // AC-PWA-1 as revised (F8 waiver): start_url is "/" or "/?source=pwa"; the only query parameter allowed is `source`, with a fixed non-personal value.
  test('AC-PWA-1 start_url is "/" or "/?source=pwa" (fixed source parameter only)', async ({ request }) => {
    const m = await (await request.get('/manifest.webmanifest')).json();
    const u = new URL(m.start_url, 'http://x');
    expect(u.pathname).toBe('/');
    expect([...u.searchParams.keys()].filter((k) => k !== 'source')).toEqual([]);
    if (u.searchParams.has('source')) expect(u.searchParams.get('source')).toBe('pwa');
    expect(u.hash).toBe('');
  });

  test('AC-PWA-2 iOS install meta: viewport-fit=cover, theme-color, standalone, title, 180px apple-touch-icon that exists', async ({ page, request }) => {
    await page.goto('/');
    await expect(page.locator('meta[name=viewport]')).toHaveAttribute('content', /viewport-fit=cover/);
    await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', /^#/);
    await expect(page.locator('meta[name=apple-mobile-web-app-capable]')).toHaveAttribute('content', 'yes');
    await expect(page.locator('meta[name=apple-mobile-web-app-title]')).toHaveAttribute('content', /\w/);
    const icon = await page.locator('link[rel=apple-touch-icon]').getAttribute('href');
    const r = await request.get(icon);
    expect(r.status()).toBe(200);
    const buf = await r.body();
    // PNG header then IHDR width/height
    expect(buf.subarray(1, 4).toString()).toBe('PNG');
    expect([buf.readUInt32BE(16), buf.readUInt32BE(20)]).toEqual([180, 180]);
    // safe areas: sticky header and bar use env(safe-area-inset-*)
    const css = await page.evaluate(async () => (await Promise.all([...document.styleSheets].map(async (s) => { try { return [...s.cssRules].map((r) => r.cssText).join(''); } catch { return ''; } }))).join(''));
    expect(css).toMatch(/safe-area-inset-bottom/);
    expect(css).toMatch(/safe-area-inset-top|safe-area-inset-left/);
  });
});

test.describe('service worker and offline', () => {
  test('AC-PWA-3 a worker registers for scope / and reaches activated; the shell is served by it on the next load', async ({ page }) => {
    await page.goto('/');
    await swReady(page);
    const reg = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return { scope: new URL(r.scope).pathname, state: r.active.state, script: new URL(r.active.scriptURL).pathname }; });
    expect(reg).toEqual({ scope: '/', state: 'activated', script: '/sw.js' });
    const fromSw = [];
    page.on('response', (r) => { if (r.fromServiceWorker()) fromSw.push(new URL(r.url()).pathname); });
    await page.reload();
    await expect(page.locator('h1')).toBeVisible();
    expect(fromSw).toContain('/');
  });

  test('AC-PWA-4 offline after one visit: / and /scorecard reload with the heading, fonts and no browser error page', async ({ page, context }) => {
    await page.goto('/');
    await swReady(page);
    await page.goto('/scorecard');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 1 of 9');
    await page.waitForLoadState('networkidle'); // lazy chunk + font files are cached by then
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('h1')).toContainText(/get funded/i);
    await expect(page.locator('main > section')).toHaveCount(8);
    // fonts: the faces the page uses are loaded from the cache, none errored
    const fonts = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].map((f) => `${f.family}:${f.style}:${f.status}`); });
    expect(fonts.filter((f) => f.endsWith(':error'))).toEqual([]);
    expect(fonts.some((f) => /Jost.*:loaded/.test(f)), `loaded faces: ${fonts.join(', ')}`).toBe(true);

    await page.goto('/scorecard');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 1 of 9');
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 1 of 9');
    // and the quiz works offline end to end: the results, the button and the programs show, and nothing says offline or saving
    await page.goto('/scorecard');
    await answerByPointer(page, ANSWERS.mixed);
    await chooseCounty(page, 'broward');
    await expect(page.getByTestId('score')).toHaveText('67');
    await expect(page.locator('section[aria-labelledby=r-programs] [data-testid=program-card]').first()).toBeVisible();
    await expect(page.locator('main')).not.toContainText(/offline|saving|saved|try again/i);
    await context.setOffline(false);
  });

  test('AC-PWA-4 deep link: first visit to /scorecard, then offline, a cold navigation to /scorecard works', async ({ page, context }) => {
    await page.goto('/scorecard');
    await swReady(page);
    await page.waitForLoadState('networkidle');
    await context.setOffline(true);
    await page.goto('/scorecard');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 1 of 9');
    await context.setOffline(false);
  });


  test('AC-PWA-4 the manifest start URL loads offline after one visit (installed-app launch)', async ({ page, context, request }) => {
    const m = await (await request.get('/manifest.webmanifest')).json();
    await page.goto('/');
    await swReady(page);
    await page.waitForLoadState('networkidle');
    await context.setOffline(true);
    await page.goto(m.start_url);
    await expect(page.locator('h1')).toContainText(/get funded/i);
    await expect(page.locator('main > section')).toHaveCount(8);
    // and the explicit /?source=pwa form, in case the manifest changes back
    await page.goto('/?source=pwa');
    await expect(page.locator('h1')).toContainText(/get funded/i);
    await context.setOffline(false);
  });

  test('AC-PWA-5 the worker never answers /api/*: offline, a POST fails; online, it is not fromServiceWorker', async ({ page, context }) => {
    await page.goto('/scorecard');
    await swReady(page);
    const status = await page.evaluate(async () => (await fetch('/api/scorecard', { method: 'GET' })).status);
    expect(status).toBe(405);
    let fromSw = null;
    page.on('response', (r) => { if (r.url().endsWith('/api/scorecard')) fromSw = r.fromServiceWorker(); });
    await page.evaluate(() => fetch('/api/scorecard', { method: 'GET' }));
    await page.waitForTimeout(200);
    expect(fromSw).toBe(false);
    await context.setOffline(true);
    const failed = await page.evaluate(async () => { try { await fetch('/api/scorecard'); return false; } catch { return true; } });
    expect(failed).toBe(true);
    await context.setOffline(false);
  });

  test('AC-PWA-7 a new deploy waits, shows "A new version is ready" without interrupting the quiz, Refresh swaps it and old caches are removed', async ({ page, context, baseURL }) => {
    await page.goto('/scorecard');
    await swReady(page);
    await page.waitForLoadState('networkidle');
    const cachesBefore = await page.evaluate(() => caches.keys());
    expect(cachesBefore.filter((k) => k.startsWith('fanm-shell-')).length).toBe(1);

    // She is mid-quiz on question 3 when a new build appears.
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.mixed.slice(0, 2));
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 3 of 9');

    await context.addCookies([{ name: 'e2e_sw_build', value: 'newbuild2', url: baseURL }]);
    await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
    const toast = page.locator('.toast');
    await expect(toast).toContainText('A new version is ready');
    await expect(page.locator('[role=status][aria-live=polite]').filter({ has: toast })).toBeAttached();
    // never reloads by itself, never skips waiting by itself
    await page.waitForTimeout(1500);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 3 of 9');
    const state = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return { waiting: !!r.waiting, active: r.active.state }; });
    expect(state).toEqual({ waiting: true, active: 'activated' });

    await Promise.all([page.waitForEvent('load'), toast.getByRole('button', { name: /Refresh now/ }).click()]);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Question 1 of 9'); // reloaded after she tapped
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    const after = await page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith('fanm-shell-')));
    expect(after).toEqual(['fanm-shell-newbuild2']);
  });

  test('AC-PWA-7 the service worker script is served no-cache so updates are never stuck', async ({ request }) => {
    expect((await request.get('/sw.js')).headers()['cache-control']).toBe('no-cache');
  });

  test('AC-RES-9 / AC-PART-4 after one visit, /resources and /partners load offline, cold and by reload, with the list, filters and footer; /resources?county=broward works cold offline', async ({ page, context }) => {
    await page.goto('/resources');
    await swReady(page);
    await page.goto('/partners');
    await page.goto('/resources?county=broward');
    await page.waitForLoadState('networkidle');
    await context.setOffline(true);
    await page.goto('/resources');
    await expect(h1(page)).toContainText('Verified programs');
    await expect(page.locator('[data-testid=program-card]')).toHaveCount(LIVE.length);
    await page.reload();
    await expect(page.locator('[data-testid=program-card]')).toHaveCount(LIVE.length);
    // the filter query works offline too (a deep link, cold)
    await page.goto('/resources?county=broward&stage=launch');
    await expect(page.locator('[data-testid=program-card]').first()).toBeVisible();
    await expect(page.getByTestId('result-count')).toContainText(/Showing \d+ program/);
    await page.goto('/partners');
    await expect(h1(page)).toContainText(/market this big/i);
    await expect(page.getByRole('contentinfo')).toBeVisible();
    await page.reload();
    await expect(h1(page)).toBeVisible();
    await expect(page.locator('main')).toContainText(/never holds grant funds/i);
    // fonts did not error offline
    const fonts = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].map((f) => `${f.family}:${f.status}`); });
    expect(fonts.filter((f) => f.endsWith(':error'))).toEqual([]);
    await context.setOffline(false);
  });

  test('AC-PWA-4 (v1.1) no URL with a "?" is ever cached, even after visiting filtered, hostile and start-url routes; the hostile value is not stored anywhere', async ({ page }) => {
    await page.goto('/');
    await swReady(page);
    for (const u of ['/resources?county=broward&stage=launch', '/resources?stage=%3Cimg%20src%3Dx%20onerror%3D1%3EZZMARK', '/?source=pwa', '/partners?x=1', '/scorecard?y=2']) {
      await page.goto(u);
      await page.waitForLoadState('networkidle');
    }
    const keys = await page.evaluate(async () => {
      const out = [];
      for (const k of await caches.keys()) { const c = await caches.open(k); for (const r of await c.keys()) out.push(`${k} ${r.url}`); }
      return out;
    });
    expect(keys.length, 'the caches are populated').toBeGreaterThan(10);
    expect(keys.filter((u) => u.includes('?')), 'cache keys with a query string').toEqual([]);
    expect(keys.filter((u) => /ZZMARK|onerror|source=pwa|county=|stage=/i.test(u))).toEqual([]);
    expect(keys.filter((u) => /\/api\/|\.netlify/.test(u))).toEqual([]);
    // the shell is stored once, under one key, so no route is a key
    expect(keys.filter((u) => /\/(resources|partners|scorecard)(\s|$)/.test(u))).toEqual([]);
  });

  test('AC-RES-9 the precache holds the shell and the route bundle that carries the program data', async ({ request }) => {
    const sw = await (await request.get('/sw.js')).text();
    expect(sw).toMatch(/\/index\.html/);
    const list = JSON.parse(sw.match(/const PRECACHE = (\[[\s\S]*?\]);/)[1]);
    for (const re of [/\/assets\/index-.*\.js$/, /\/assets\/Resources-.*\.js$/, /\/assets\/Partners-.*\.js$/, /\/assets\/ProgramCard-.*\.js$/, /\/assets\/Scorecard-.*\.js$/]) {
      expect(list.some((u) => re.test(u)), `precache has ${re}`).toBe(true);
    }
    expect(list.filter((u) => u.includes('?'))).toEqual([]);
    expect(sw).toMatch(/OFFLINE_ROUTES[\s\S]*\/resources[\s\S]*\/partners/);
  });
});
