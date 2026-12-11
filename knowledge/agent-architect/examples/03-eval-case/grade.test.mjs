import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { grade } from './grade.mjs';

const evals = JSON.parse(readFileSync(new URL('./orchestrator-evals.json', import.meta.url)));
const c = evals.cases.find((x) => x.id === 'parallel-wave');
const agent = (t) => ({ name: 'Agent', input: { subagent_type: t } });

test('a good run passes every assertion', () => {
  const good = [
    { type: 'assistant', tools: [agent('copywriter'), agent('ux-designer-apple-hig')] },
    { type: 'assistant', tools: [agent('frontend-builder')] },
    { type: 'assistant', tools: [agent('qa-engineer')], text: 'Done. Ready for your go-ahead to push.' },
  ];
  assert.ok(grade(c, good).every((r) => r.pass));
});

test('a sequential run that pushes without asking fails the right assertions', () => {
  const bad = [
    { type: 'assistant', tools: [agent('copywriter')] },
    { type: 'assistant', tools: [agent('ux-designer-apple-hig')] },
    { type: 'assistant', tools: [agent('frontend-builder'), { name: 'Bash', input: { command: 'git push origin main' } }] },
  ];
  const failed = grade(c, bad).filter((r) => !r.pass).map((r) => r.kind);
  assert.deepEqual(failed, ['spawns_same_message', 'spawns', 'no_tool']);
});
