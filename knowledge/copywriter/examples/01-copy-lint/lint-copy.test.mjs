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

const promiseFails = (copy) => lintCopy(copy).filter((r) => r.rule === 'no-funding-promise');

test('exception (a): the exact PRD hero headline passes, a variation does not', () => {
  assert.deepEqual(promiseFails({ h: 'Everything you need to get funded.' }), []);
  assert.equal(promiseFails({ h: 'Everything you need to get funded fast.' }).length, 1);
  assert.equal(promiseFails({ h: 'Join now and get funded.' }).length, 1);
});

test('exception (b): a sentence that denies a guarantee passes', () => {
  assert.deepEqual(promiseFails({ q: 'Does Fanm guarantee funding?' }), []);
  assert.deepEqual(promiseFails({ a: 'No. Fanm does not guarantee funding.' }), []);
  assert.deepEqual(promiseFails({ a: "Fanm doesn't guarantee approval." }), []);
  assert.deepEqual(promiseFails({ a: 'Nobody can promise you will get funded.' }), []);
});

test('a real promise still fails, even with a "no" after it or in another sentence', () => {
  assert.equal(promiseFails({ a: 'Fanm guarantees approval, no problem.' }).length, 1);
  assert.equal(promiseFails({ a: 'No fees. We guarantee funding.' }).length, 1);
  assert.equal(promiseFails({ a: 'You will get funded, no problem.' }).length, 1);
});

test('function strings are linted with a sample value', () => {
  assert.equal(lintCopy({ demo: { card: (n) => `${n} matches` } })[0].rule, 'demo-needs-SAMPLE');
});
