// AC-PART-1..4 on /partners, AC-PAY-1..6 for "Become a founding Giver" and "Gift a seat".
import { test, expect, h1, pageText, visit } from './fixtures.mjs';

test.describe('/partners', () => {
  test('AC-PART-1 h1, title, one main, the five blocks, "never holds grant funds", the single-county note', async ({ page }) => {
    await visit(page, '/partners');
    await expect(page).toHaveTitle('Partner with Fanm · The Fanm Collective');
    await expect(h1(page)).toHaveCount(1);
    await expect(page.getByRole('main')).toHaveCount(1);
    for (const label of ['The model', 'The flywheel', 'The math', 'The engine', 'The proof']) await expect(page.locator('.block .label', { hasText: label }), label).toHaveCount(1);
    await expect(page.locator('main')).toContainText(/Fanm never holds grant funds/);
    await expect(page.locator('main')).toContainText(/Single-county cohorts/);
  });

  test('AC-PART-1 every statistic shows a source link in a new tab and a verified date; no "first" or "only" claim', async ({ page }) => {
    await visit(page, '/partners');
    const stats = page.locator('figure.stat');
    const n = await stats.count();
    expect(n).toBeGreaterThanOrEqual(2);
    let unsourced = 0;
    for (let i = 0; i < n; i++) {
      const f = stats.nth(i);
      const link = f.locator('a[href^="https://"]');
      if (await link.count() === 0) { unsourced++; expect(await f.innerText(), 'only Fanm\'s own scope tile has no source').toMatch(/\b3\b|counties/i); continue; }
      await expect(link.first()).toHaveAttribute('target', '_blank');
      await expect(link.first()).toHaveAttribute('rel', /noopener noreferrer/);
      await expect(link.first()).toHaveAccessibleName(/new tab/i);
      await expect(f).toContainText(/verified [A-Z][a-z]+ \d{1,2}, 20\d\d/i);
    }
    expect(unsourced).toBeLessThanOrEqual(1);
    const text = await pageText(page);
    expect(text).not.toMatch(/\b(the|a) (first|only)\b|#1|first 100|number one/i);
    expect(text).not.toMatch(/smakk|solopreneur studio/i);
  });

  test('AC-PART-1 /partners has no form, input, textarea or select, and no email or name field (the page is read-only)', async ({ page }) => {
    await visit(page, '/partners');
    await expect(page.locator('form, input, textarea, select, [contenteditable=true], [role=textbox], [role=combobox]')).toHaveCount(0);
    const dlg = await page.getByTestId('demo-dialog').locator('input, select, textarea, form').count();
    expect(dlg).toBe(0);
  });

  test('AC-PART-2 the illustrative packages say so inside the same card, and are read by a screen reader', async ({ page }) => {
    await visit(page, '/partners');
    const items = page.locator('ul[aria-label] > li.card-surface');
    await expect(items).toHaveCount(3);
    for (const [i, name] of ['Chapter', 'Cohort', 'Cohort + Match'].entries()) {
      await expect(items.nth(i)).toContainText(name);
      await expect(items.nth(i)).toContainText(/illustrative|sample/i);
      expect(await items.nth(i).evaluate((e) => !!e.closest('[aria-hidden=true]'))).toBe(false);
    }
    await expect(page.locator('main')).toContainText(/Illustrative packages and prices/);
  });

  test('AC-PART-3 / AC-PAY-1..3 "Become a founding Giver" and "Gift a seat" open the message-only dialog: no inputs, no request, Escape returns focus', async ({ page, watch }) => {
    await visit(page, '/partners');
    await expect(page.locator('main')).toContainText(/Not tax-deductible/i);
    for (const name of [/Sponsor a cohort/, /Request the investor deck/, /Become a founding Giver/, /Gift a seat/]) {
      const b = page.getByRole('button', { name });
      await b.scrollIntoViewIfNeeded();
      await b.focus();
      await page.waitForLoadState('networkidle');
      const before = watch.requests.length;
      await page.keyboard.press('Enter');
      const dlg = page.getByTestId('demo-dialog');
      await expect(dlg).toBeVisible();
      await expect(dlg).toContainText(/Nothing is charged or stored/);
      await expect(dlg.locator('input, select, textarea, form, iframe')).toHaveCount(0);
      expect(watch.requests.slice(before)).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(dlg).toBeHidden();
      await expect(b).toBeFocused();
    }
  });

  test('AC-PART-4 / AC-L11-10.2 "Partner with Fanm" is a footer link on every route, not in the header and not in the landing sections', async ({ page }) => {
    for (const path of ['/', '/resources', '/partners']) {
      await visit(page, path);
      await expect(page.locator('footer').getByRole('link', { name: 'Partner with Fanm' }), path).toHaveAttribute('href', '/partners');
      await expect(page.locator('header.site-header a[href="/partners"]'), `${path} header`).toHaveCount(0);
    }
    await visit(page, '/');
    expect(await page.locator('main a[href="/partners"]').count(), 'no link to /partners inside the landing sections (the footer is the only one)').toBe(0);
    await page.locator('footer').getByRole('link', { name: 'Partner with Fanm' }).click();
    await expect(page).toHaveURL(/\/partners$/);
    await expect(h1(page)).toBeFocused();
  });
});
