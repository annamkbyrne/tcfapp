import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkStat } from './check-stat.mjs';

const good = JSON.parse(readFileSync(new URL('./stat.json', import.meta.url)));
const today = new Date('2026-12-11');

test('the verified SBCS stat passes', () => assert.deepEqual(checkStat(good, today), []));

test('a number that differs from the source quote fails', () => {
  const p = checkStat({ ...good, value: 64, display: 'When facing challenges, 64% of small employer firms lean on personal funds.' }, today);
  assert.ok(p.includes('quote does not contain 64%'));
});

test('a home-page link and a missing verified date fail', () => {
  const p = checkStat({ ...good, source: { ...good.source, url: 'https://www.fedsmallbusiness.org/' }, verifiedOn: undefined }, today);
  assert.ok(p.includes('source.url must be the report page, not a home page'));
  assert.ok(p.includes('missing verifiedOn'));
});

test('the same stat goes stale after 180 days', () => {
  assert.deepEqual(checkStat(good, new Date('2027-06-09')), []); // day 180 is still fresh
  assert.match(checkStat(good, new Date('2027-06-10'))[0], /^stale: verified 181 days ago/);
});

test('hype words in the display line fail', () => {
  const p = checkStat({ ...good, display: 'The only stat you need: 54% of firms always lean on owners.' }, today);
  assert.ok(p.includes('display uses a banned claim word'));
});
