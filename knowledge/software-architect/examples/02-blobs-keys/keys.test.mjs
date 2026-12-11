import test from 'node:test';
import assert from 'node:assert/strict';
import { keys, checkKey, checkStoreName, emailHash, newId } from './keys.mjs';

test('scorecard keys are versioned and month-prefixed', () => {
  const id = newId();
  const k = keys.scorecard(new Date('2026-12-11T15:00:00Z'), id);
  assert.equal(k, `v1/2026-12/${id}`);
  assert.ok(k.startsWith(keys.monthPrefix(new Date('2026-12-01'))));
});

test('contact keys hash the email, case- and space-insensitively', () => {
  const a = keys.contact('Nadi@Example.com '), b = keys.contact('nadi@example.com');
  assert.equal(a, b);
  assert.match(a, /^v1\/[0-9a-f]{64}$/);
  assert.equal(a, `v1/${emailHash('nadi@example.com')}`);
});

test('rejects keys that break Blobs limits or leak PII', () => {
  assert.throws(() => checkKey('/v1/x'), /bad key/);
  assert.throws(() => checkKey('v1/' + 'a'.repeat(600)), /bad key/);
  assert.throws(() => checkKey('v1/nadi@example.com'), /email/);
  assert.equal(checkKey('v1/' + 'é'.repeat(298)).length, 301); // 3 + 596 bytes = 599 bytes: allowed
  assert.throws(() => checkKey('v1/' + 'é'.repeat(299)), /bad key/); // 601 bytes
});

test('rejects bad ids (no path traversal into another key space)', () => {
  assert.throws(() => keys.session('../console-sessions/x'), /bad id/);
  assert.throws(() => keys.job('ABC'), /bad id/);
});

test('store names are checked against the 64-byte rule and the known list', () => {
  assert.equal(checkStoreName('proposals'), 'proposals');
  assert.throws(() => checkStoreName('a/b'), /bad store/);
  assert.throws(() => checkStoreName('secrets'), /unknown store/);
});
