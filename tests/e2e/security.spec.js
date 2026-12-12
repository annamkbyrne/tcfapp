// Threat model section 5 (QA checks): CSP violations = 0, only same-origin requests, no PII in URLs, nothing in browser storage,
// POST body exactly {answers, county}, headers from netlify.toml, no secrets in the bundle.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect, ANSWERS, LIVE, h1, startScorecard, answerByPointer, chooseCounty } from './fixtures.mjs';

const REVIEW = JSON.parse(readFileSync(new URL('../../content/resources-review.json', import.meta.url), 'utf8'));

async function fullJourney(page, county = 'miami-dade') {
  await page.goto('/');
  await page.getByRole('link', { name: 'Get my free score' }).first().click();
  await expect(page).toHaveURL(/\/scorecard$/);
  await answerByPointer(page, ANSWERS.mixed);
  await chooseCounty(page, county);
  await expect(page.getByTestId('score')).toBeVisible();
}

test.describe('CSP and network', () => {
  test('AC-SEC-4 zero CSP violations across the landing, the dialogs, the whole Scorecard, results, /resources (also hostile), /partners (service worker allowed)', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, serviceWorkers: 'allow' });
    const page = await ctx.newPage();
    const seen = [];
    await page.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`)); });
    page.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) seen.push(m.text()); });
    const flush = async () => { seen.push(...await page.evaluate(() => window.__csp || [])); };
    await page.goto('/');
    await page.locator('#faq details').first().locator('summary').click();
    await page.locator('#pricing').getByRole('button', { name: /Reserve my Member seat/ }).click();
    await page.keyboard.press('Escape');
    await flush();
    await fullJourney(page);
    await flush();
    for (const path of ['/resources', '/resources?county=broward&stage=launch&type=loan', '/resources?stage=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E&county=%22%3E%3Csvg%2Fonload%3Dalert(1)%3E', '/partners', '/nowhere-v11']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      await flush();
    }
    await page.goto('/partners');
    await page.getByRole('button', { name: /Become a founding Giver/ }).click();
    await page.keyboard.press('Escape');
    await flush();
    expect(seen).toEqual([]);
    await ctx.close();
  });

  test('R-1 (v1.1) history.state after the Scorecard holds only the router keys and the step: no answers, no county', async ({ page }) => {
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.mixed);
    await chooseCounty(page, 'palm-beach');
    const state = await page.evaluate(() => JSON.stringify(history.state));
    expect(state).not.toMatch(/palm|broward|miami|llc-ein|business-only|prefer-not|@/i);
    const keys = Object.keys(JSON.parse(state)).sort();
    expect(keys.filter((k) => !['idx', 'key', 'step', 'usr'].includes(k))).toEqual([]);
    await page.reload();
    expect(await page.evaluate(() => JSON.stringify(history.state))).not.toMatch(/palm|broward|miami|llc-ein/i);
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

  test('AC-V3-8 / AC-SEC-4 every request is same-origin across all four routes (no font CDN, no analytics, no payment provider, no link prefetch to a program site)', async ({ page, watch }) => {
    await fullJourney(page);
    for (const p of ['/resources', '/partners']) { await page.goto(p); await page.waitForLoadState('networkidle'); }
    const foreign = watch.requests.filter((r) => !r.url.startsWith(watch.origin));
    expect(foreign.map((r) => r.url)).toEqual([]);
  });

  test('AC-SC11-2.3 / T-FN the one POST has exactly {answers, county}; no request, URL or header carries anything personal; every other request is a GET', async ({ page, watch }) => {
    await fullJourney(page, 'miami-dade');
    await page.goto('/resources?county=broward');
    const posts = watch.requests.filter((r) => r.method === 'POST');
    expect(posts.length).toBe(1);
    expect(new URL(posts[0].url).pathname).toBe('/api/scorecard');
    const body = JSON.parse(posts[0].body);
    expect(Object.keys(body).sort()).toEqual(['answers', 'county']);
    expect(body.county).toBe('miami-dade');
    expect(Object.keys(body.answers).sort()).toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);
    for (const r of watch.requests) {
      expect(r.url, 'URL carries no PII').not.toMatch(/@|%40|email|firstname/i);
      expect(r.body ?? '', 'body carries no PII').not.toMatch(/@|email|name/i);
    }
    expect(watch.requests.filter((r) => !['GET', 'POST'].includes(r.method))).toEqual([]);
  });

  test('AC-SC-6.5 / AC-LAND-2 nothing from the Scorecard or the filters in localStorage, sessionStorage, IndexedDB, cookies or the Cache API; no personal data in the address bar', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, serviceWorkers: 'allow' });
    const page = await ctx.newPage();
    await fullJourney(page);
    expect(page.url()).not.toMatch(/pii|example|@|answers|score=/i);
    await page.goto('/resources?stage=launch&county=broward');
    await page.waitForLoadState('networkidle');
    await page.goto('/resources?stage=%3Cb%3EQQMARK%3C%2Fb%3E');
    await page.waitForLoadState('networkidle');
    const dump = await page.evaluate(async () => {
      const cacheEntries = [];
      for (const k of await caches.keys()) { const c = await caches.open(k); for (const r of await c.keys()) cacheEntries.push(r.url); }
      return { local: { ...localStorage }, session: { ...sessionStorage }, idb: (await indexedDB.databases?.()) ?? [], cacheEntries, cookie: document.cookie };
    });
    expect(dump.local).toEqual({});
    expect(dump.session).toEqual({});
    expect(dump.idb).toEqual([]);
    expect(dump.cookie).toBe('');
    expect(dump.cacheEntries.filter((u) => /\/api\/|pii|example|@|\?|QQMARK/.test(u))).toEqual([]);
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
    await chooseCounty(page, 'rather-not');
    await expect(page.getByTestId('score')).toHaveText('100');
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
  test('AC-SEC-4 / AC-PWA-8 security headers on the four pages and a filtered deep link, and the service worker rules', async ({ request }) => {
    for (const path of ['/', '/scorecard', '/resources', '/partners', '/resources?county=broward']) {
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
    // AC-SC11-1: the Function takes the four counties, no county, or null; "other" is NOT a value (security review F-9)
    for (const c of ['miami-dade', 'broward', 'palm-beach', 'elsewhere', null]) expect((await post({ ...ok, county: c })).status(), `county ${c}`).toBe(201);
    expect((await post({ answers: ok.answers })).status(), 'no county key').toBe(201);
    for (const c of ['other', 'Broward', '', 5, ['broward'], '__proto__', '<script>']) expect((await post({ ...ok, county: c })).status(), `county ${JSON.stringify(c)}`).toBe(400);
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

  test('F-11 / AC-RES-6 dist/ holds no dropped or excluded record, no lead from leads_not_added, and not the review file', async () => {
    const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
    const root = new URL('../../dist', import.meta.url).pathname;
    const files = walk(root);
    expect(files.filter((f) => /resources-review|leads/i.test(f)), 'the review file is not shipped').toEqual([]);
    const text = files.filter((f) => /\.(js|css|html|webmanifest|json|svg|txt|map)$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n');
    const live = new Set(LIVE.map((r) => r.id));
    const dropped = REVIEW.records.filter((r) => !live.has(r.id));
    expect(dropped.length, 'the review file has records that are not live').toBeGreaterThan(0);
    const bad = [];
    for (const r of dropped) {
      if (text.includes(`\`${r.id}\``) || text.includes(`"${r.id}"`) || text.includes(`'${r.id}'`)) bad.push(`id ${r.id}`);
      if (r.name && r.name.length > 12 && text.includes(r.name)) bad.push(`name ${r.name}`);
      if (r.url && text.includes(r.url)) bad.push(`url ${r.url}`);
    }
    for (const lead of REVIEW.leads_not_added) {
      const head = String(typeof lead === 'string' ? lead : JSON.stringify(lead)).split(/[:(,]/)[0].trim();
      if (head.length > 12 && text.includes(head)) bad.push(`lead ${head}`);
    }
    expect(bad).toEqual([]);
    // and the live records carry a passing structured fee result, as the data contract says
    expect(LIVE.every((r) => r.fee_screen_result === 'pass')).toBe(true);
    expect(text).not.toMatch(/fee_screen_result:`(fail|unknown)`|leads_not_added|resources-review/);
  });

  test('F-11 dist/ has no drop_reason other than null, no leads_not_added and no amber-grant', async () => {
    const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
    const text = walk(new URL('../../dist', import.meta.url).pathname).filter((f) => /\.(js|css|html|json|txt|map)$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n');
    const reasons = [...text.matchAll(/drop_reason["']?\s*[:=]\s*([^,}\n]{0,40})/g)].map((m) => m[1].trim());
    expect(reasons.filter((r) => !/^(null|void 0|!1)$/.test(r)), 'drop_reason values other than null').toEqual([]);
    expect(text).not.toMatch(/leads_not_added/);
    expect(text).not.toMatch(/amber-grant/i);
  });

  test('AC-RES-6.7 no fixture id and no "test-" record id in dist/', async () => {
    const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
    const text = walk(new URL('../../dist', import.meta.url).pathname).filter((f) => f.endsWith('.js')).map((f) => readFileSync(f, 'utf8')).join('\n');
    expect(text.match(/id:`test-[a-z0-9-]+`/g) ?? []).toEqual([]);
  });
});

test.describe('route error page (security C-3)', () => {
  test('a failed route chunk shows the plain error page: no stack, no <pre>, no "Unexpected Application Error"', async ({ page }) => {
    await page.goto('/');
    await expect(h1(page)).toBeVisible();
    await page.route(/\/assets\/Resources-[^/]+\.js/, (r) => r.abort());
    await page.evaluate(() => { history.pushState({}, '', '/resources'); dispatchEvent(new PopStateEvent('popstate')); });
    await expect(page.getByRole('link', { name: /home/i })).toBeVisible();
    await expect(page.locator('pre')).toHaveCount(0);
    const text = await page.locator('body').innerText();
    expect(text).not.toMatch(/Unexpected Application Error|Failed to fetch dynamically imported|TypeError|at \S+ \(|\.js:\d+/i);
    await expect(h1(page)).toBeVisible();
  });
});
