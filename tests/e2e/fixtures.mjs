// Shared fixtures for the v1.1 release gate.
//  - `watch`: records every request, every CSP violation, console errors and page errors for the test.
//  - `makeAxeBuilder`: one place for the WCAG tags (A, AA, 2.1, 2.2 AA), as in knowledge/qa-engineer/examples.
//  - Scorecard helpers for the v1.1 flow: no intro screen, nine questions (8 scored + the county), no name or email step.
import { readFileSync } from 'node:fs';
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
// Stage labels are the v1.1 ones: stage IV reads "Ready to apply", never "Funded" (AC-SC11-6).
export const EXPECT = {
  allZero: { score: 0, stage: 'I. Idea', stageId: 'idea', fixes: [2, 3, 1] },
  allMax: { score: 100, stage: 'V. Scale', stageId: 'scale', fixes: [] },
  mixed: { score: 67, stage: 'III. Loan-ready', stageId: 'loan-ready', fixes: [6, 8, 3] },
  tie: { score: 63, stage: 'III. Loan-ready', stageId: 'loan-ready', fixes: [4, 6, 7] },
  preferNot: { score: 92, stage: 'V. Scale', stageId: 'scale', fixes: [8] },
};

// Question 9 answers: radio value -> what the Function must receive (undefined = no county key at all).
export const COUNTY = {
  'miami-dade': { label: 'Miami-Dade', api: 'miami-dade', link: 'miami-dade' },
  broward: { label: 'Broward', api: 'broward', link: 'broward' },
  'palm-beach': { label: 'Palm Beach', api: 'palm-beach', link: 'palm-beach' },
  other: { label: 'Somewhere else in Florida', api: 'elsewhere', link: undefined },
  'rather-not': { label: "I'd rather not say", api: undefined, link: undefined },
};

// The real bundled data, read the same way the build reads it (AC-MATCH-2: no mocks).
export const FILE = JSON.parse(readFileSync(new URL('../../content/resources.json', import.meta.url), 'utf8'));
export const LIVE = FILE.resources.filter((r) => r.status === 'live');

export const test = base.extend({
  watch: async ({ page, baseURL }, use) => {
    const w = { requests: [], violations: [], consoleErrors: [], pageErrors: [] };
    page.on('request', (r) => w.requests.push({ url: r.url(), method: r.method(), body: r.postData(), type: r.resourceType() }));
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

export const h1 = (page) => page.getByRole('heading', { level: 1 });

/** goto, then wait until the route's h1 has rendered (the Scorecard, Resources and Partners routes are lazy chunks, so counting elements right after goto races). */
export async function visit(page, path) {
  await page.goto(path);
  await expect(h1(page)).toBeVisible();
}

/** /scorecard opens on Question 1 at once (AC-SC11-0). There is no intro screen and no Start button. */
export async function startScorecard(page) {
  await page.goto('/scorecard');
  await expect(h1(page)).toContainText('Question 1 of 9');
}

/** A pointer tap on an answer label. A tap auto-advances after 250 ms on questions 1 to 8. `answerIds` are for Q1.. in order. */
export async function answerByPointer(page, answerIds) {
  for (let i = 0; i < answerIds.length; i++) {
    const q = i + 1;
    await expect(h1(page)).toContainText(`Question ${q} of 9`);
    await page.locator(`input[name="q${q}"][value="${answerIds[i]}"]`).locator('xpath=ancestor::label').click();
  }
}

/**
 * Choose a county on Question 9 and get to the results. Works whether or not a tap advances on its own:
 * (AC-SC11-1.2 says it should; the Next button is the keyboard path either way.)
 */
export async function chooseCounty(page, county = 'broward') {
  await expect(h1(page)).toContainText('Question 9 of 9');
  await page.locator(`input[name="q9"][value="${county}"]`).locator('xpath=ancestor::label').click();
  const score = page.getByTestId('score');
  const next = page.getByRole('button', { name: /Show my results/ });
  await expect(score.or(next)).toBeVisible();
  if (!(await score.isVisible())) await next.click({ timeout: 2000 }).catch(() => {});
  await expect(score).toBeVisible();
}

export async function reachResults(page, key = 'mixed', county = 'broward') {
  await startScorecard(page);
  await answerByPointer(page, ANSWERS[key]);
  await chooseCounty(page, county);
}

/** Replace the save endpoint. `handler(route, n)` gets the 1-based call number; returns the list of bodies it saw. */
export async function stubSave(page, handler) {
  const seen = [];
  await page.route('**/api/scorecard', (route) => {
    seen.push(route.request().postData());
    return handler(route, seen.length);
  });
  return seen;
}

/** Every text on the visible page, plus text inside closed <details> and [hidden] (so a hidden promise is still caught). */
export async function pageText(page) {
  return page.evaluate(() => document.body.innerText + '\n' + [...document.querySelectorAll('[hidden], details:not([open])')].map((e) => e.textContent).join('\n'));
}

/** A sentence splitter for "only as a denial" checks. */
export const sentences = (t) => t.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);

/** An independent oracle for AC-MATCH-1, written from the acceptance text (not imported from src/). */
const GROUP = { advising: 'help', program: 'help', grant: 'grant', pitch: 'pitch', event: 'pitch', loan: 'loan', microloan: 'loan' };
const PRIORITY = {
  idea: ['help', 'pitch', 'grant', 'loan'], launch: ['help', 'grant', 'pitch', 'loan'], 'loan-ready': ['loan', 'help', 'grant', 'pitch'],
  funded: ['grant', 'loan', 'pitch', 'help'], scale: ['loan', 'pitch', 'grant', 'help'],
};
export function expectedMatch(stage, county, limit = 3) {
  const real = ['miami-dade', 'broward', 'palm-beach'].includes(county) ? county : 'elsewhere';
  const order = PRIORITY[stage];
  const rank = (r) => { const i = order.indexOf(GROUP[r.type] ?? 'zzz'); return i === -1 ? 99 : i; };
  return LIVE
    .filter((r) => r.counties.some((c) => c === 'statewide' || c === 'national') || r.counties.includes(real))
    .filter((r) => !r.stages || r.stages.includes(stage))
    .sort((a, b) => rank(a) - rank(b) || a.name.toLowerCase().localeCompare(b.name.toLowerCase()) || a.id.localeCompare(b.id))
    .slice(0, limit);
}


// ---- /resources oracle (written from AC-RES-3, independent of src/) ----
export const COUNTIES = ['miami-dade', 'broward', 'palm-beach'];
export const GROUPS = ['help', 'grant', 'pitch', 'loan'];
export const STAGE_IDS = ['idea', 'launch', 'loan-ready', 'funded', 'scale'];
const groupOf = (r) => GROUP[r.type] ?? 'other';
export function expectedList({ county, type, stage } = {}) {
  return LIVE.filter((r) => (!county || r.counties.some((c) => c === 'statewide' || c === 'national') || r.counties.includes(county))
    && (!type || groupOf(r) === type) && (!stage || !r.stages || r.stages.includes(stage)));
}
/** AC-RES-3.8: fewer than 8 live records show no control; else a control shows only if some option gives a non-empty, smaller list. */
export function expectedVisibility(n = LIVE.length) {
  if (n < 8) return { county: false, type: false, stage: false };
  const helps = (key, options) => options.some((o) => { const k = expectedList({ [key]: o }).length; return k > 0 && k < LIVE.length; });
  return { county: helps('county', COUNTIES), type: helps('type', [...new Set(LIVE.map(groupOf))]), stage: helps('stage', STAGE_IDS) };
}

/** Rewrite the bundled program data in transit (the data is compiled into the JS chunk), to test "computed from the data, never typed". */
export async function rewriteData(page, { oldest, dropSecond }) {
  await page.route('**/assets/*.js', async (route) => {
    const res = await route.fetch();
    let t = await res.text();
    if (t.includes('id:`score-national`')) {
      if (oldest) t = t.replace('verified:`2026-12-11`', `verified:\`${oldest}\``);
      if (dropSecond) { const i = t.indexOf('status:`live`', t.indexOf('status:`live`') + 1); t = t.slice(0, i) + 'status:`drop`' + t.slice(i + 'status:`live`'.length); }
    }
    await route.fulfill({ response: res, body: t });
  });
}
