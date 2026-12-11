import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { checkPlan } from './check-plan.mjs';

const AGENTS = readdirSync(new URL('../../../../.claude/agents/', import.meta.url)).map((f) => f.replace(/\.md$/, ''));
const plan = JSON.parse(readFileSync(new URL('./plan.json', import.meta.url)));

test('the example plan passes and flags protected paths for a normal commit', () => {
  const r = checkPlan(plan, AGENTS);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.protectedTouches, ['fn:netlify/functions/scorecard.mjs']);
});

test('two experts on the same folder in one wave is caught', () => {
  const bad = structuredClone(plan);
  bad.waves[0].push({ id: 'copy2', owner: 'frontend-builder', files: ['src/lib/copy/'], needs: [] });
  assert.match(checkPlan(bad, AGENTS).errors.join('\n'), /copy and copy2 both touch/);
});

test('a dependency in the same wave is caught', () => {
  const bad = structuredClone(plan);
  bad.waves[0].push({ id: 'early-ui', owner: 'frontend-builder', files: ['src/x.js'], needs: ['flow'] });
  assert.match(checkPlan(bad, AGENTS).errors.join('\n'), /needs flow, which is not in an earlier wave/);
});

test('a task held back a wave for no reason is caught (lost parallelism)', () => {
  const bad = structuredClone(plan);
  const copy = bad.waves[0].splice(2, 1)[0];
  bad.waves[1].push(copy);
  assert.match(checkPlan(bad, AGENTS).errors.join('\n'), /copy: could start in wave 1, not 2/);
});

test('unknown or orchestrator owners are caught', () => {
  const bad = structuredClone(plan);
  bad.waves[0][0].owner = 'designer';
  bad.waves[0][1].owner = 'orchestrator';
  const e = checkPlan(bad, [...AGENTS]).errors.join('\n');
  assert.match(e, /unknown owner designer/);
  assert.match(e, /orchestrator routes/);
});
