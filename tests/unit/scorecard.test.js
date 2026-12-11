import { describe, it, expect } from 'vitest';
import { score, points, isValidAnswers, stageFor, QUESTIONS, STAGES, TIE_ORDER } from '../../src/lib/scorecard/index.js';

const best = { 1: 'llc-ein', 2: 'business-only', 3: 'software-pl', 4: 'two-plus', 5: 'over-10k', 6: 'written-budget', 7: 'plan-and-deck', 8: '680-plus' };
const worst = { 1: 'not-yet', 2: 'mixed', 3: 'not-yet', 4: 'none', 5: 'none', 6: 'not-yet', 7: 'no', 8: 'dont-know' };

describe('question set', () => {
  it('each question tops out at 3 points (24 total)', () => {
    for (const q of Object.values(QUESTIONS)) expect(Math.max(...Object.values(q.options))).toBe(3);
  });
  it('matches the PRD answer counts and points', () => {
    expect(Object.keys(QUESTIONS[1].options)).toHaveLength(4);
    expect(Object.keys(QUESTIONS[2].options)).toHaveLength(3);
    expect(Object.keys(QUESTIONS[4].options)).toHaveLength(3);
    expect(QUESTIONS[2].options['yes-but-mix']).toBe(1);
    expect(QUESTIONS[4].options.one).toBe(2);
    expect(QUESTIONS[8].options['prefer-not']).toBe(1);
  });
  it('tie order is 2,3,1,4,6,7,8,5', () => {
    expect(TIE_ORDER).toEqual([2, 3, 1, 4, 6, 7, 8, 5]);
  });
});

describe('score', () => {
  it('all max: 100, Scale, no fixes', () => {
    expect(score(best)).toEqual({ total: 24, score: 100, stage: 'scale', stageLabel: 'V. Scale', recommendedPlan: 'circle-giver-invite', topFixes: [] });
  });
  it('all zero: 0, Idea, fixes 2,3,1', () => {
    const r = score(worst);
    expect(r.score).toBe(0);
    expect(r.stage).toBe('idea');
    expect(r.recommendedPlan).toBe('free-idea-checklist');
    expect(r.topFixes).toEqual([2, 3, 1]);
  });
  it('Q8 "Prefer not to say" is 1 point', () => {
    expect(points({ ...best, 8: 'prefer-not' })[8]).toBe(1);
    expect(score({ ...best, 8: 'prefer-not' }).total).toBe(22);
  });
  it('lowest score first, then tie order', () => {
    expect(score({ ...best, 5: 'none', 8: 'under-600', 2: 'yes-but-mix' }).topFixes).toEqual([5, 2, 8]);
  });
  it('ties between equal scores follow 2,3,1,4,6,7,8,5', () => {
    // every question at 1 point where possible: Q4 has no 1-point answer, so Q4 = 2.
    const ones = { 1: 'sole-no-ein', 2: 'yes-but-mix', 3: 'sometimes', 4: 'one', 5: 'under-2k', 6: 'rough', 7: 'in-head', 8: 'under-600' };
    expect(score(ones).topFixes).toEqual([2, 3, 1]);
  });
  it('skips full-point questions even when they come first in the tie order', () => {
    const r = score({ ...best, 2: 'business-only', 3: 'software-pl', 1: 'llc-ein', 4: 'none', 6: 'rough', 7: 'in-head' });
    expect(r.topFixes).toEqual([4, 6, 7]);
  });
  it('returns fewer than 3 fixes when fewer questions are below full marks', () => {
    expect(score({ ...best, 5: 'none' }).topFixes).toEqual([5]);
  });
});

// Build answers with an exact point total, so each boundary can be tested on both sides.
const POINT_STEPS = {
  1: ['not-yet', 'sole-no-ein', 'sole-ein', 'llc-ein'],
  3: ['not-yet', 'sometimes', 'monthly', 'software-pl'],
  5: ['none', 'under-2k', '2k-10k', 'over-10k'],
  6: ['not-yet', 'rough', 'number-and-use', 'written-budget'],
  7: ['no', 'in-head', 'one-page', 'plan-and-deck'],
  8: ['dont-know', 'under-600', '600-679', '680-plus'],
};
function withTotal(n) {
  const a = { 2: 'mixed', 4: 'none' };
  let left = n;
  for (const q of Object.keys(POINT_STEPS)) {
    const take = Math.min(3, left);
    a[q] = POINT_STEPS[q][take];
    left -= take;
  }
  expect(left).toBe(0); // 18 points reachable here; Q2 and Q4 stay at 0
  return a;
}

describe('stage boundaries (score = round(points / 24 * 100))', () => {
  // 6 pts = 25, 5 pts = 20.83 -> 21
  it('24/25: 5 points is 21 Idea, 6 points is 25 Launch', () => {
    expect(score(withTotal(5))).toMatchObject({ score: 21, stage: 'idea' });
    expect(score(withTotal(6))).toMatchObject({ score: 25, stage: 'launch' });
  });
  // 11 pts = 45.8 -> 46, 12 pts = 50
  it('49/50: 11 points is 46 Launch, 12 points is 50 Loan-ready', () => {
    expect(score(withTotal(11))).toMatchObject({ score: 46, stage: 'launch' });
    expect(score(withTotal(12))).toMatchObject({ score: 50, stage: 'loan-ready' });
  });
  // 17 pts = 70.8 -> 71, 18 pts = 75
  it('74/75: 17 points is 71 Loan-ready, 18 points is 75 Funded', () => {
    expect(score(withTotal(17))).toMatchObject({ score: 71, stage: 'loan-ready' });
    expect(score(withTotal(18))).toMatchObject({ score: 75, stage: 'funded' });
  });
  // 21 pts = 87.5 -> 88, 22 pts = 91.67 -> 92 (no total lands on 89 or 90 exactly)
  it('89/90: 21 points is 88 Funded, 22 points is 92 Scale', () => {
    expect(score({ ...best, 5: 'none', 6: 'not-yet', 7: 'no' }).total).toBe(15);
    expect(score({ ...best, 7: 'no' })).toMatchObject({ total: 21, score: 88, stage: 'funded' });
    expect(score({ ...best, 7: 'in-head' })).toMatchObject({ total: 22, score: 92, stage: 'scale' });
  });
  it('stageFor covers every integer 0-100 exactly once, with the PRD edges', () => {
    for (let v = 0; v <= 100; v++) expect(STAGES.filter((s) => v >= s.min && v <= s.max)).toHaveLength(1);
    expect([stageFor(24), stageFor(25), stageFor(49), stageFor(50), stageFor(74), stageFor(75), stageFor(89), stageFor(90)].map((s) => s.id))
      .toEqual(['idea', 'launch', 'launch', 'loan-ready', 'loan-ready', 'funded', 'funded', 'scale']);
  });
});

describe('invalid answers are rejected, not scored as zero', () => {
  it('missing question', () => {
    const { 4: _omit, ...missing } = best;
    expect(() => score(missing)).toThrow(/question 4 not answered/);
    expect(isValidAnswers(missing)).toBe(false);
  });
  it('unknown answer, wrong type, wrong question option', () => {
    expect(() => score({ ...best, 2: 'maybe' })).toThrow(/unknown answer/);
    expect(() => score({ ...best, 2: 3 })).toThrow(/unknown answer/);
    expect(() => score({ ...best, 2: 'rough' })).toThrow(/unknown answer/); // belongs to Q6
  });
  it('prototype keys are not answers', () => {
    expect(() => score({ ...best, 1: 'constructor' })).toThrow(/unknown answer/);
    expect(() => score({ ...best, 1: '__proto__' })).toThrow(/unknown answer/);
  });
  it('non-object input', () => {
    expect(() => score(null)).toThrow(/answers must be an object/);
    expect(isValidAnswers(undefined)).toBe(false);
  });
  it('a valid set passes isValidAnswers', () => {
    expect(isValidAnswers(best)).toBe(true);
  });
});
