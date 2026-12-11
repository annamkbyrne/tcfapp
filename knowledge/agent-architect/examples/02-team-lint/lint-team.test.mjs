import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { lintTeam } from './lint-team.mjs';

function team(agents) {
  const root = mkdtempSync(join(tmpdir(), 'team-'));
  mkdirSync(join(root, '.claude/agents'), { recursive: true });
  mkdirSync(join(root, '.claude/skills/known'), { recursive: true });
  writeFileSync(join(root, '.claude/skills/known/SKILL.md'), '---\nname: known\ndescription: "Known. Use when testing."\n---\nBody\n');
  for (const [f, text] of Object.entries(agents)) writeFileSync(join(root, '.claude/agents', f), text);
  return root;
}
const good = (name) => `---\nname: ${name}\ndescription: "Does x. Use when y."\ndisallowedTools: Agent, SendMessage\nskills:\n  - known\n---\nEnd with the Handoff block.\n`;

test('a good expert passes (knowledge check off)', () => {
  assert.deepEqual(lintTeam(team({ 'a.md': good('a') }), { requireKnowledge: false }).errors, []);
});

test('catches what Claude Code would silently skip', () => {
  const e = lintTeam(team({
    'colon.md': good('fanm:a'),
    'nodesc.md': good('b').replace(/description:.*\n/, ''),
    'late.md': '\n' + good('c'),
  }), { requireKnowledge: false }).errors.join('\n');
  assert.match(e, /invalid name fanm:a/);
  assert.match(e, /nodesc.md: no description/);
  assert.match(e, /late.md: no frontmatter on line 1/);
});

test('catches missing skills, missing Agent ban and missing Handoff', () => {
  const bad = good('d').replace('  - known', '  - unknown').replace('disallowedTools: Agent, SendMessage\n', '').replace('End with the Handoff block.', 'Do things.');
  const e = lintTeam(team({ 'd.md': bad }), { requireKnowledge: false }).errors.join('\n');
  assert.match(e, /skill unknown not found/);
  assert.match(e, /must disallow Agent/);
  assert.match(e, /no Handoff instruction/);
});

test('requires "Before you answer" and a knowledge folder', () => {
  const e = lintTeam(team({ 'a.md': good('a') })).errors.join('\n');
  assert.match(e, /no "Before you answer" section/);
  assert.match(e, /knowledge\/a\/docs and examples missing/);
});

test('requires a valid model, a "Who you are" section and a personality field', () => {
  const e = lintTeam(team({ 'b.md': good('b').replace('---\n', '---\nmodel: gpt-4\n') })).errors.join('\n');
  assert.match(e, /model must be opus, sonnet, haiku/);
  assert.match(e, /no "Who you are" section/);
  assert.match(e, /no personality field/);
});
