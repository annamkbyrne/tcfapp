// Shared fixtures for the release gate.
//  - `watch`: records every request, every CSP violation, console errors and page errors for the test.
//  - `makeAxeBuilder`: one place for the WCAG tags (A, AA, 2.1, 2.2 AA), as in knowledge/qa-engineer/examples.
import { test as base, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

export const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

export const ANSWERS = {
  // points per question in comments. ids from src/lib/scorecard/index.js
  allZero: ['not-yet', 'mixed', 'not-yet', 'none', 'none', 'not-yet', 'no', 'dont-know'], // 0 -> 0, Idea
  allMax: ['llc-ein', 'business-only', 'software-pl', 'two-plus', 'over-10k', 'written-budget', 'plan-and-deck', '680-plus'], // 24 -> 100, Scale
  // 3,3,2,2,2,1,2,1 = 16 -> 67, Loan-ready, fixes 6,8,3
  mixed: ['llc-ein', 'business-only', 'monthly', 'one', '2k-10k', 'rough', 'one-page', 'prefer-not'],
  // 3,3,3,0,1,1,1,3 = 15 -> 63 (62.5 rounds up), Loan-ready, fixes 4,6,7
  tie: ['llc-ein', 'business-only', 'software-pl', 'none', 'under-2k', 'rough', 'in-head', '680-plus'],
  // 3,3,3,3,3,3,3,1 = 22 -> 92, Scale, fix 8 only
  preferNot: ['llc-ein', 'business-only', 'software-pl', 'two-plus', 'over-10k', 'written-budget', 'plan-and-deck', 'prefer-not'],
};
export const EXPECT = {
  allZero: { score: 0, stage: 'I. Idea', fixes: [2, 3, 1] },
  allMax: { score: 100, stage: 'V. Scale', fixes: [] },
  mixed: { score: 67, stage: 'III. Loan-ready', fixes: [6, 8, 3] },
  tie: { score: 63, stage: 'III. Loan-ready', fixes: [4, 6, 7] },
  preferNot: { score: 92, stage: 'V. Scale', fixes: [8] },
};

export const test = base.extend({
  watch: async ({ page, baseURL }, use) => {
    const w = { requests: [], violations: [], consoleErrors: [], pageErrors: [] };
    page.on('request', (r) => w.requests.push({ url: r.url(), method: r.method(), body: r.postData() }));
    page.on('console', (m) => {
      if (m.type() === 'error') w.consoleErrors.push(m.text());
      if (/Content Security Policy|Refused to/i.test(m.text())) w.violations.push(`console: ${m.text()}`);
    });
    page.on('pageerror', (e) => w.pageErrors.push(String(e)));
    // Browsers fire this DOM event for every CSP violation.
    await page.addInitScript(() => {
      window.__csp = [];
      document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
    });
    w.collectCsp = async () => {
      const inPage = await page.evaluate(() => window.__csp || []).catch(() => []);
      return [...w.violations, ...inPage];
    };
    w.origin = new URL(baseURL).origin;
    await use(w);
  },
  makeAxeBuilder: async ({ page }, use) => {
    await use(() => new AxeBuilder({ page }).withTags(WCAG));
  },
});
export { expect };

/** Stable fingerprint: never snapshot the whole violations array. */
export const fingerprint = (r) => r.violations.map((v) => ({ rule: v.id, impact: v.impact, targets: v.nodes.map((n) => n.target) }));

/** Scan the current state and assert zero violations. Attaches the full results for debugging. */
export async function expectNoAxeViolations(page, makeAxeBuilder, testInfo, label) {
  const results = await makeAxeBuilder().analyze();
  await testInfo.attach(`axe-${label}`, { body: JSON.stringify(results, null, 2), contentType: 'application/json' });
  expect(fingerprint(results), `axe violations in state "${label}"`).toEqual([]);
}

/** The scoring pages. Radios live inside `label.answer`. A pointer tap auto-advances after 250 ms. */
export async function startScorecard(page) {
  await page.goto('/scorecard');
  await page.getByRole('button', { name: /Start my scorecard/ }).click();
}

export async function answerByPointer(page, answerIds, QUESTIONS_COPY) {
  for (let i = 0; i < answerIds.length; i++) {
    const q = i + 1;
    await expect(page.getByRole('heading', { level: 1 })).toContainText(`Question ${q} of 8`);
    await page.locator(`input[name="q${q}"][value="${answerIds[i]}"]`).locator('xpath=ancestor::label').click();
  }
}

export async function fillDetails(page, { name = 'Tess', email = 'tess@example.com', county = 'broward' } = {}) {
  await expect(page.getByRole('heading', { level: 1 })).toContainText('your results?');
  await page.getByLabel('First name').fill(name);
  await page.getByLabel('Email').fill(email);
  if (county) await page.getByLabel(/County/).selectOption(county);
}

export async function reachResults(page, key = 'mixed', details) {
  await startScorecard(page);
  await answerByPointer(page, ANSWERS[key]);
  await fillDetails(page, details);
  await page.getByRole('button', { name: /Show my results/ }).click();
}
