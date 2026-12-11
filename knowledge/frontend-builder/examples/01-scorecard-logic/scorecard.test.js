import test from 'node:test';
import assert from 'node:assert/strict';
import { score, QUESTIONS } from './scorecard.js';

const best = { 1: 'llc-ein', 2: 'business-only', 3: 'software-pl', 4: 'two-plus', 5: 'over-10k', 6: 'written-budget', 7: 'plan-and-deck', 8: '680-plus' };
const worst = { 1: 'not-yet', 2: 'mixed', 3: 'not-yet', 4: 'none', 5: 'none', 6: 'not-yet', 7: 'no', 8: 'dont-know' };

test('every question is worth at most 3 points (24 total)', () => {
  for (const q of Object.values(QUESTIONS)) assert.equal(Math.max(...Object.values(q.options)), 3);
});

test('full marks: 100, Scale, no fixes', () => {
  assert.deepEqual(score(best), { total: 24, score: 100, stage: 'scale', stageLabel: 'V. Scale', recommendedPlan: 'circle-giver-invite', topFixes: [] });
});

test('all zero: tie order 2, 3, 1 picks the fixes', () => {
  const r = score(worst);
  assert.equal(r.score, 0);
  assert.equal(r.stage, 'idea');
  assert.deepEqual(r.topFixes, [2, 3, 1]);
});

test('lowest score wins before tie order', () => {
  // Q5 = 0, Q8 = 1, Q2 = 1, everything else full: 0 first, then the 1s by tie order (2 before 8).
  const r = score({ ...best, 5: 'none', 8: 'under-600', 2: 'yes-but-mix' });
  assert.deepEqual(r.topFixes, [5, 2, 8]);
});

test('"Prefer not to say" counts as 1 point', () => {
  assert.equal(score({ ...best, 8: 'prefer-not' }).total, 22);
});

test('stage boundaries follow round(pts/24*100)', () => {
  // 6 pts -> 25 (Launch), 21 pts -> 87.5 -> 88 (Funded), 22 pts -> 91.7 -> 92 (Scale)
  const withTotal = (n) => { // lower Q answers from full marks until the total is n
    const a = { ...best }; let t = 24;
    const down = [[5, 'none', 3], [6, 'not-yet', 3], [7, 'no', 3], [4, 'none', 3], [3, 'not-yet', 3], [1, 'not-yet', 3]];
    for (const [q, v, d] of down) if (t - d >= n) { a[q] = v; t -= d; }
    return a;
  };
  assert.equal(score(withTotal(6)).stage, 'launch');
  assert.equal(score(withTotal(21)).score, 88);
  assert.equal(score(withTotal(21)).stage, 'funded');
});

test('unanswered or unknown answers are errors, not zeros', () => {
  const { 4: _, ...missing } = best;
  assert.throws(() => score(missing), /question 4 not answered/);
  assert.throws(() => score({ ...best, 2: 'maybe' }), /unknown answer/);
});
