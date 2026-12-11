import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { screen } from './screen.mjs';

const today = new Date('2026-12-11');
const [sba, fake, pitch] = JSON.parse(readFileSync(new URL('./resources.sample.json', import.meta.url)));

test('a real SBA loan on sba.gov, verified today, is accepted', () => {
  assert.deepEqual(screen(sba, today), { verdict: 'accept', reasons: [] });
});

test('the FTC scam pattern is rejected for every signal', () => {
  const r = screen(fake, today);
  assert.equal(r.verdict, 'reject');
  const all = r.reasons.join('\n');
  for (const s of ['up-front fee', 'gift card', 'free money', 'SSN', 'does not exist', 'not .gov', 'unsolicited', 'source']) {
    assert.match(all, new RegExp(s), `expected a reason mentioning ${s}`);
  }
});

test('race-based eligibility and stale verification go to review, not straight in', () => {
  const r = screen(pitch, today);
  assert.equal(r.verdict, 'review');
  assert.match(r.reasons.join('\n'), /race or ethnicity/);
  assert.match(r.reasons.join('\n'), /last verified 285 days ago/);
});

test('"SBA grant to start your business" is rejected even on a good-looking page', () => {
  const r = screen({ ...sba, type: 'grant', description: 'An SBA grant to start your business.' }, today);
  assert.equal(r.verdict, 'reject');
  assert.match(r.reasons.join('\n'), /does not provide grants/);
});

test('a passed deadline or a future verified date is rejected', () => {
  assert.equal(screen({ ...sba, deadline: '2026-11-30' }, today).verdict, 'reject');
  assert.equal(screen({ ...sba, verifiedOn: '2027-01-01' }, today).verdict, 'reject');
});
