import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parseHandoff, route } from './handoff.mjs';

const agents = readdirSync(new URL('../../../../.claude/agents/', import.meta.url)).map((f) => f.replace(/\.md$/, ''));
const sample = readFileSync(new URL('./sample-handoff.md', import.meta.url), 'utf8');

test('parses all six fields, with repeated Next lines', () => {
  const h = parseHandoff(sample);
  assert.equal(h.Next.length, 2);
  assert.match(h.Summary[0], /POST \/api\/scorecard/);
});

test('routes Next lines and adds the security and QA gates the expert forgot', () => {
  const r = route(parseHandoff(sample), { agents, from: 'api-integration-engineer' });
  assert.deepEqual(r.next.map((n) => n.agent), ['frontend-builder', 'netlify-engineer', 'security-engineer', 'qa-engineer']);
  assert.deepEqual(r.problems, []);
  assert.equal(r.askUser.length, 1); // the orchestrator asks the user, not another expert
});

test('rejects a block missing fields', () => {
  assert.throws(() => parseHandoff('## Handoff\nSummary: x\nNext: none'), /missing: Files changed/);
});

test('flags unknown agents and self-handoffs', () => {
  const h = parseHandoff('## Handoff\nSummary: s\nFiles changed: none\nDecisions: none\nChecks: none\nOpen questions: none\nNext: copywriter - more\nNext: designer - x');
  const r = route(h, { agents, from: 'copywriter' });
  assert.deepEqual(r.next, []);
  assert.equal(r.problems.length, 2);
});
