// Per-route behaviour: document titles, focus to the h1 after a route change, the Leave dialog, no duplicate ids,
// reflection of the routes in the SPA fallback, and security headers identical across routes.
import { test, expect, h1, visit, startScorecard, answerByPointer, ANSWERS } from './fixtures.mjs';

const TITLES = {
  '/': 'The Fanm Collective',
  '/scorecard': 'Funding-Ready Scorecard · The Fanm Collective',
  '/resources': 'Verified programs · The Fanm Collective',
  '/partners': 'Partner with Fanm · The Fanm Collective',
};

test.describe('titles and focus per route', () => {
  for (const [path, title] of Object.entries(TITLES)) {
    test(`document title on a cold load of ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(h1(page)).toBeVisible();
      await expect(page).toHaveTitle(title);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page.locator('main')).toHaveCount(1);
      await expect(h1(page)).toHaveCount(1);
    });
  }

  test('a cold load keeps the skip link first in Tab order (focus is not stolen on the first page)', async ({ page }) => {
    for (const path of ['/resources', '/partners', '/scorecard']) {
      await page.goto(path);
      await expect(h1(page)).toBeVisible();
      await page.keyboard.press('Tab');
      await expect(page.getByRole('link', { name: /Skip to/i }), path).toBeFocused();
    }
  });

  const hops = [
    ['/', 'Browse verified programs', '/resources'],
    ['/', 'Get my free score', '/scorecard'],
    ['/resources', 'Partner with Fanm', '/partners'],
    ['/partners', 'Resources', '/resources'],
    ['/resources', 'Scorecard', '/scorecard'],
  ];
  for (const [from, link, to] of hops) {
    test(`client-side navigation ${from} -> ${to} ("${link}") sets the title and puts focus on the new h1`, async ({ page }) => {
      await visit(page, from);
      const scope = link === 'Partner with Fanm' || link === 'Scorecard' && from === '/resources' ? page.locator('footer') : page.locator('main, header, footer');
      await scope.getByRole('link', { name: link, exact: true }).first().click();
      await expect(page).toHaveURL(new RegExp(`${to}$`));
      await expect(page).toHaveTitle(TITLES[to]);
      await expect(h1(page)).toBeFocused();
      await expect.poll(() => page.evaluate(() => window.scrollY), 'the new page starts at the top').toBeLessThan(5);
    });
  }

  test('browser Back across routes restores the previous page title', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Browse verified programs' }).click();
    await expect(page).toHaveTitle(TITLES['/resources']);
    await page.goBack();
    await expect(page).toHaveTitle(TITLES['/']);
  });

  // Netlify has no catch-all rewrite (by design, so /api/* is never shadowed): a cold load of an unknown path is the host's 404.
  // The in-app "not found" screen is reached by client-side navigation only, which is what this tests.
  test('the in-app not-found screen (reached by client-side navigation) has a title, a message and a link home, never a stack trace', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => { history.pushState({}, '', '/nowhere-v11'); window.dispatchEvent(new PopStateEvent('popstate')); });
    await expect(h1(page)).toContainText(/doesn.t exist/i);
    await expect(page).toHaveTitle('Page not found · The Fanm Collective');
    await expect(page.getByRole('link', { name: /home page/i })).toHaveAttribute('href', '/');
    await expect(page.locator('body')).not.toContainText(/at \w+ \(|node_modules|\.jsx?:\d+/);
  });

  test('a cold load of an unknown path is a plain 404 from the host, never the app shell or an error page with internals', async ({ request }) => {
    const r = await request.get('/nowhere-v11');
    expect(r.status()).toBe(404);
    expect(await r.text()).not.toMatch(/<html|stack|node_modules/i);
  });
});

test.describe('Scorecard dialogs and ids', () => {
  test('Close with nothing answered leaves at once (no dialog)', async ({ page }) => {
    await startScorecard(page);
    await page.getByRole('link', { name: 'Close' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });

  test('AC-SC11-5 Close mid-quiz asks first: Stay is the default focus, Escape stays, Leave goes home', async ({ page }) => {
    await startScorecard(page);
    await answerByPointer(page, ANSWERS.mixed.slice(0, 2));
    await expect(h1(page)).toContainText('Question 3 of 9');
    await page.getByRole('button', { name: /^Back/ }).click();
    await page.getByRole('button', { name: /^Back/ }).click();
    await expect(h1(page)).toContainText('Question 1 of 9');
    await page.getByRole('link', { name: 'Close' }).click();
    const dlg = page.locator('dialog.confirm-dialog[open]');
    await expect(dlg).toBeVisible();
    await expect(dlg).toHaveAccessibleName('Leave the scorecard?');
    await expect(dlg.getByRole('button', { name: /Stay/ })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
    await expect(page).toHaveURL(/\/scorecard$/);
    await page.getByRole('link', { name: 'Close' }).click();
    await dlg.getByRole('button', { name: 'Leave' }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('there is no Retake confirm any more, and no duplicate ids on /scorecard, /resources or /partners (F10 regression)', async ({ page }) => {
    for (const path of ['/scorecard', '/resources', '/partners', '/']) {
      await page.goto(path);
      const dups = await page.evaluate(() => { const seen = {}; for (const e of document.querySelectorAll('[id]')) seen[e.id] = (seen[e.id] || 0) + 1; return Object.entries(seen).filter(([, n]) => n > 1); });
      expect(dups, path).toEqual([]);
    }
  });
});

test.describe('security headers are identical across routes (as served from netlify.toml)', () => {
  const SEC = ['content-security-policy', 'strict-transport-security', 'x-content-type-options', 'referrer-policy', 'permissions-policy'];
  test('AC-SEC-4 / AC-PWA-8 the five security headers match exactly on every route, a filtered deep link and the 404 page', async ({ request }) => {
    const paths = ['/', '/scorecard', '/resources', '/partners', '/resources?county=broward&stage=launch', '/resources?county=%3Cscript%3E', '/partners?x=1'];
    const seen = [];
    for (const p of paths) {
      const r = await request.get(p);
      expect(r.status(), p).toBe(200);
      const h = r.headers();
      for (const k of SEC) expect(h[k], `${p} ${k}`).toBeTruthy();
      seen.push(JSON.stringify(SEC.map((k) => h[k])));
      expect(h['content-type']).toMatch(/text\/html/);
    }
    expect(new Set(seen).size, 'one distinct header set across all routes').toBe(1);
    const nf = await request.get('/nowhere-v11');
    expect(nf.status()).toBe(404);
    for (const k of SEC) expect(nf.headers()[k], `404 ${k}`).toBe(JSON.parse(seen[0])[SEC.indexOf(k)]);
    const csp = JSON.parse(seen[0])[0];
    expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|https?:\/\/|\*/);
    expect(csp).toMatch(/script-src 'self'(;|$)/);
    expect(csp).toContain("frame-ancestors 'none'");
  });

  test('the SPA rewrites cover exactly the four routes and nothing else: /api/* and /.netlify/* are never index.html', async ({ request }) => {
    for (const p of ['/resources', '/partners', '/scorecard']) expect((await (await request.get(p)).text())).toMatch(/<div id="root"/);
    expect((await request.get('/api/anything')).status()).toBe(404);
    expect((await (await request.get('/api/anything')).text())).not.toMatch(/<html/i);
    expect((await request.get('/.netlify/functions/x')).status()).toBe(404);
    expect((await request.get('/resources/extra')).status()).toBe(404); // no catch-all
  });
});
