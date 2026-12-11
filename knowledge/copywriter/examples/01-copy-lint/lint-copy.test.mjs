import test from 'node:test';
import assert from 'node:assert/strict';
import { lintCopy } from './lint-copy.mjs';
import good from './landing.js';
import bad from './bad-landing.js';

test('the landing copy has no failures', () => {
  assert.deepEqual(lintCopy(good).filter((r) => r.level === 'fail'), []);
});

test('the bad copy trips every rule it was written to break', () => {
  const rules = new Set(lintCopy(bad).map((r) => r.rule.replace(/ \(\d+\)$/, '')));
  for (const r of ['no-first-only-claim', 'no-funding-promise', 'no-vague-link', 'no-click', 'demo-needs-SAMPLE',
    'no-interjection', 'no-we-in-errors', 'error-needs-a-next-step', 'no-robotic-error', 'sentence-over-25-words', 'passive-voice']) {
    assert.ok(rules.has(r), `expected ${r}`);
  }
});

test('"only" in an ordinary sentence is not a claim', () => {
  assert.deepEqual(lintCopy({ body: 'It only takes 3 minutes.' }), []);
});

test('function strings are linted with a sample value', () => {
  assert.equal(lintCopy({ demo: { card: (n) => `${n} matches` } })[0].rule, 'demo-needs-SAMPLE');
});
