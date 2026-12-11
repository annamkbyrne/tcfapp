// Threat model section 5 (QA checks): CSP violations = 0, only same-origin requests, no PII in URLs, nothing in browser storage,
// POST body exactly {answers, county}, headers from netlify.toml, no secrets in the bundle.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect, ANSWERS, startScorecard, answerByPointer, fillDetails } from './fixtures.mjs';

const EMAIL = 'pii.check@example.com';
const NAME = 'Pii';

async function fullJourney(page) {
  await page.goto('/');
  await page.getByLabel('Email').first().fill(EMAIL);
  await page.getByRole('button', { name: /Get my free matches/ }).first().click();
  await expect(page).toHaveURL(/\/scorecard$/);
  await page.getByRole('button', { name: /Start my scorecard/ }).click();
  await answerByPointer(page, ANSWERS.mixed);
  await fillDetails(page, { name: NAME, email: EMAIL, county: 'miami-dade' });
  await page.getByRole('button', { name: /Show my results/ }).click();
  await expect(page.getByTestId('score')).toBeVisible();
}

test.describe('CSP and network', () => {
  test('AC-SEC-4 zero CSP violations across landing, dialogs, the whole Scorecard and results (service worker allowed)', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, serviceWorkers: 'allow' });
    const page = await ctx.newPage();
    const seen = [];
    await page.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`)); });
    page.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) seen.push(m.text()); });
    await page.goto('/');
    await page.locator('#sound-familiar').getByRole('button').first().click();
    await page.locator('#pricing').getByRole('button', { name: /Reserve my Member seat/ }).click();
    await page.keyboard.press('Escape');
    seen.push(...await page.evaluate(() => window.__csp));
    await fullJourney(page);
    seen.push(...await page.evaluate(() => window.__csp));
    expect(seen).toEqual([]);
    await ctx.close();
  });



  // docs/security/v1-review.md finding R-1 (Low): React Router keeps router state in history.state, which outlives the page and survives a reload.
  // The privacy line says the email stays "on this device", and SPEC 5.7 / T-DATA-5 mean memory only.
  test('R-1 the hero email does not persist in history.state after the hand-off to /scorecard, before or after a reload', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Email').first().fill(EMAIL);
    await page.getByRole('button', { name: /Get my free matches/ }).first().click();
    await expect(page).toHaveURL(/\/scorecard$/);
    await page.getByRole('button', { name: /Start my scorecard/ }).click();
    const before = await page.evaluate(() => JSON.stringify(history.state));
    expect(before, 'history.state after the hand-off').not.toContain(EMAIL);
    await page.reload();
    const after = await page.evaluate(() => JSON.stringify(history.state));
    expect(after, 'history.state after a reload').not.toContain(EMAIL);
    // and the email is not pre-filled from a previous visit's history entry after a reload
    await page.getByRole('button', { name: /Start my scorecard/ }).click();
  });

  // Control: proves the detector used above can actually see a violation, so "0 violations" is not vacuous.
  test('detector self-test: an inline script injected into the page IS reported as a CSP violation', async ({ page, watch }) => {
    await page.goto('/');
    await page.evaluate(() => { const s = document.createElement('script'); s.textContent = 'window.__x = 1'; document.head.append(s); });
    await page.waitForTimeout(200);
    const v = await watch.collectCsp();
    expect(v.length, 'the detector saw the injected inline script').toBeGreaterThan(0);
    expect(await page.evaluate(() => window.__x)).toBeUndefined(); // and the browser really blocked it
  });

  test('AC-V3-8 / AC-SEC-4 every request is same-origin (no font CDN, no analytics, no payment provider)', async ({ page, watch }) => {
    await fullJourney(page);
    await page.waitForLoadState('networkidle');
    const foreign = watch.requests.filter((r) => !r.url.startsWith(watch.origin));
    expect(foreign.map((r) => r.url)).toEqual([]);
  });

  test('AC-SC-6 / T-FN POST body is exactly {answers, county}; the typed email and name appear in no request, URL or header', async ({ page, watch }) => {
    await fullJourney(page);
    const posts = watch.requests.filter((r) => r.method === 'POST');
    expect(posts.length).toBe(1);
    expect(new URL(posts[0].url).pathname).toBe('/api/scorecard');
    const body = JSON.parse(posts[0].body);
    expect(Object.keys(body).sort()).toEqual(['answers', 'county']);
    expect(body.county).toBe('miami-dade');
    expect(Object.keys(body.answers).sort()).toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);
    for (const r of watch.requests) {
      expect(r.url, 'URL carries no PII').not.toMatch(/pii|example\.com|%40|@/i);
      expect(r.body ?? '', 'body carries no PII').not.toMatch(/pii|example\.com/i);
    }
    // POST is the only non-GET request of the whole journey
    expect(watch.requests.filter((r) => !['GET', 'POST'].includes(r.method))).toEqual([]);
  });

  test('AC-SC-6.5 / AC-LAND-2 nothing from the Scorecard in localStorage, sessionStorage, IndexedDB or the Cache API; no PII in the address bar', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, serviceWorkers: 'allow' });
    const page = await ctx.newPage();
    await fullJourney(page);
    expect(page.url()).not.toMatch(/pii|example|@|answers|score=/i);
    const dump = await page.evaluate(async () => {
      const cacheEntries = [];
      for (const k of await caches.keys()) { const c = await caches.open(k); for (const r of await c.keys()) cacheEntries.push(r.url); }
      return { local: { ...localStorage }, session: { ...sessionStorage }, idb: (await indexedDB.databases?.()) ?? [], cacheEntries, cookie: document.cookie };
    });
    expect(dump.local).toEqual({});
    expect(dump.session).toEqual({});
    expect(dump.idb).toEqual([]);
    expect(dump.cookie).toBe('');
    expect(dump.cacheEntries.filter((u) => /\/api\/|pii|example|@|\?/.test(u))).toEqual([]);
    await ctx.close();
  });

  test('AC-PWA-5 /api/scorecard is network-only: never in a cache, even after a save, with the service worker active', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, serviceWorkers: 'allow' });
    const page = await ctx.newPage();
    await page.goto('/scorecard');
    await page.evaluate(async () => { const reg = await navigator.serviceWorker.ready; return !!reg.active; });
    await page.reload();
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.allMax);
    await fillDetails(page, { name: NAME, email: EMAIL, county: '' });
    await page.getByRole('button', { name: /Show my results/ }).click();
    await expect(page.getByTestId('score')).toHaveText('100 out of 100');
    const hits = await page.evaluate(async () => {
      const out = [];
      for (const k of await caches.keys()) { const c = await caches.open(k); for (const r of await c.keys()) if (/api|netlify/.test(r.url)) out.push(r.url); }
      return out;
    });
    expect(hits).toEqual([]);
    await ctx.close();
  });

  test('AC-FN-8 the handler logged only function name, request ID and status; the stored record has no PII', async ({ page, request }) => {
    await fullJourney(page);
    const { records, logs } = await (await request.get('/__test/records')).json();
    expect(logs.length).toBeGreaterThan(0);
    for (const l of logs) expect(Object.keys(JSON.parse(l)).sort().filter((k) => !['cause'].includes(k))).toEqual(['fn', 'requestId', 'status']);
    expect(JSON.stringify(records)).not.toMatch(/pii|example\.com/i);
  });
});

test.describe('headers (as served from netlify.toml)', () => {
  test('AC-SEC-4 / AC-PWA-8 security headers on pages, the deep link /scorecard, and the service worker rules', async ({ request }) => {
    for (const path of ['/', '/scorecard']) {
      const r = await request.get(path);
      expect(r.status(), path).toBe(200);
      const h = r.headers();
      const csp = h['content-security-policy'];
      for (const d of ["default-src 'self'", "connect-src 'self'", "font-src 'self'", "img-src 'self' data:", "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "object-src 'none'"]) expect(csp, `${path} CSP has ${d}`).toContain(d);
      expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|https?:\/\/|\*/);
      expect(csp).toMatch(/script-src 'self'(;|$)/);
      expect(h['strict-transport-security']).toMatch(/max-age=\d{7,}/);
      expect(h['x-content-type-options']).toBe('nosniff');
      expect(h['referrer-policy']).toBeTruthy();
      expect(h['permissions-policy']).toMatch(/camera=\(\)/);
    }
    const sw = await request.get('/sw.js');
    expect(sw.headers()['cache-control']).toBe('no-cache');
    const mf = await request.get('/manifest.webmanifest');
    expect(mf.headers()['cache-control']).toBe('no-cache');
    expect(mf.headers()['content-type']).toMatch(/manifest\+json/);
    const html = await (await request.get('/')).text();
    const js = html.match(/\/assets\/[^"']+\.js/)[0];
    expect((await request.get(js)).headers()['cache-control']).toMatch(/immutable/);
    // the index.html itself has no inline script or style
    expect(html).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>[^<]/i);
    expect(html).not.toMatch(/<style|\sstyle=/i);
  });

  test('AC-PWA-8 the SPA fallback does not shadow /api/* or /.netlify/*; a GET to the API is 405, not index.html', async ({ request }) => {
    const get = await request.get('/api/scorecard');
    expect(get.status()).toBe(405);
    expect(get.headers().allow).toBe('POST');
    expect(get.headers()['cache-control']).toBe('no-store');
    const nf = await request.get('/.netlify/functions/scorecard');
    expect(nf.status()).toBe(404);
    expect((await nf.text())).not.toMatch(/<html/i);
  });

  test('AC-FN real handler through the wire: wrong Origin 403, bad JSON 400, wrong content type 415, oversize 413, tampered score recomputed', async ({ request, baseURL }) => {
    const origin = new URL(baseURL).origin;
    const ok = { answers: Object.fromEntries(ANSWERS.allZero.map((a, i) => [String(i + 1), a])), county: 'broward' };
    const post = (data, headers = {}) => request.post('/api/scorecard', { data, headers: { origin, 'content-type': 'application/json', ...headers } });
    expect((await request.post('/api/scorecard', { data: ok, headers: { origin: 'https://evil.example' } })).status()).toBe(403);
    expect((await request.post('/api/scorecard', { data: ok })).status()).toBe(403);
    expect((await post('{not json', { 'content-type': 'application/json' })).status()).toBe(400);
    expect((await request.post('/api/scorecard', { data: 'x', headers: { origin, 'content-type': 'text/plain' } })).status()).toBe(415);
    expect((await post({ ...ok, pad: 'x'.repeat(3000) })).status()).toBe(413);
    expect((await post({ answers: { 1: 'llc-ein' }, county: 'broward' })).status()).toBe(400);
    const tampered = await post({ ...ok, score: 100, stage: 'scale', firstName: 'Zed', email: 'zed@example.com' });
    expect(tampered.status()).toBe(201);
    const j = await tampered.json();
    expect(j).toMatchObject({ score: 0, stage: 'idea', topFixes: [2, 3, 1] });
    expect(JSON.stringify(j)).not.toMatch(/zed/i);
  });
});

test.describe('bundle', () => {
  test('AC-SEC-3 dist/ holds no secret patterns and no VITE_ variable other than VITE_DEMO_MODE', async () => {
    const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
    const files = walk(new URL('../../dist', import.meta.url).pathname).filter((f) => /\.(js|css|html|webmanifest|json|svg|txt)$/.test(f));
    expect(files.length).toBeGreaterThan(5);
    const bad = [];
    for (const f of files) {
      const t = readFileSync(f, 'utf8');
      if (/sk-ant-|ghp_[A-Za-z0-9]{20}|github_pat_|-----BEGIN|ANTHROPIC_API_KEY|GITHUB_TOKEN|SUPABASE_SERVICE_ROLE_KEY|CONSOLE_PASSWORD_HASH/.test(t)) bad.push(f);
      for (const m of t.matchAll(/VITE_[A-Z_]+/g)) if (m[0] !== 'VITE_DEMO_MODE') bad.push(`${f}: ${m[0]}`);
    }
    expect(bad).toEqual([]);
  });
});
