// Lints .claude/agents and .claude/skills against the Claude Code load rules
// (https://code.claude.com/docs/en/sub-agents#subagent-files-claude-code-skips) and Fanm conventions.
// `claude plugin validate` only warns on a missing description and accepts a ':' in a name,
// but Claude Code skips both at load time. This catches them.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

function frontmatter(text) {
  if (!text.startsWith('---\n')) return null;              // opening --- must be line 1
  const end = text.indexOf('\n---', 4);
  if (end < 0) return null;
  const fm = {}; let listKey = null;
  for (const line of text.slice(4, end).split('\n')) {
    const item = /^\s+-\s+(.+)$/.exec(line);
    if (item && listKey) { fm[listKey].push(item[1].trim()); continue; }
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (kv) {
      listKey = kv[2] === '' ? kv[1] : null;
      fm[kv[1]] = kv[2] === '' ? [] : kv[2].replace(/^"(.*)"$/, '$1');
    }
  }
  return { fm, body: text.slice(end + 4) };
}

export function lintTeam(root, { requireKnowledge = true } = {}) {
  const errors = [];
  const agentsDir = join(root, '.claude/agents'), skillsDir = join(root, '.claude/skills');
  const skills = new Set(readdirSync(skillsDir).filter((d) => existsSync(join(skillsDir, d, 'SKILL.md'))));
  for (const s of skills) {
    const text = readFileSync(join(skillsDir, s, 'SKILL.md'), 'utf8');
    const p = frontmatter(text);
    if (!p) { errors.push(`skill ${s}: no frontmatter on line 1`); continue; }
    if (!p.fm.description) errors.push(`skill ${s}: no description`);
    if ((p.fm.description || '').length > 1536) errors.push(`skill ${s}: description over 1,536 chars`);
    if (p.fm['disable-model-invocation'] === 'true') errors.push(`skill ${s}: disable-model-invocation blocks preloading`);
    if (text.split('\n').length > 500) errors.push(`skill ${s}: SKILL.md over 500 lines`);
  }
  const agents = readdirSync(agentsDir).filter((f) => f.endsWith('.md'));
  const names = new Set();
  for (const f of agents) {
    const p = frontmatter(readFileSync(join(agentsDir, f), 'utf8'));
    if (!p) { errors.push(`${f}: no frontmatter on line 1 (would load as documentation)`); continue; }
    const { fm, body } = p;
    if (!fm.name) errors.push(`${f}: no name (would load as documentation)`);
    else {
      if (fm.name.startsWith('-') || fm.name.includes(':') || fm.name.length > 256) errors.push(`${f}: invalid name ${fm.name} (skipped at load)`);
      if (names.has(fm.name)) errors.push(`${f}: duplicate name ${fm.name}`);
      names.add(fm.name);
    }
    if (!fm.description) errors.push(`${f}: no description (skipped at load)`);
    for (const s of fm.skills || []) if (!skills.has(s)) errors.push(`${f}: skill ${s} not found`);
    if ((fm.skills || []).length > 32) errors.push(`${f}: more than 32 skills (rest not preloaded)`);
    if (fm.name !== 'orchestrator' && !/Agent/.test(fm.disallowedTools || '')) errors.push(`${f}: experts must disallow Agent (route via orchestrator)`);
    if (!/## Handoff|Handoff block/.test(body)) errors.push(`${f}: no Handoff instruction`);
    if (requireKnowledge) {
      if (!/^## Before you answer/m.test(body)) errors.push(`${f}: no "Before you answer" section`);
      // Brains (docs/agent-brains.md): a valid model, a personality the model can see, and one for the Console list.
      if (!/^(opus|sonnet|haiku|fable|inherit|claude-[a-z0-9-]+)$/.test(fm.model || '')) errors.push(`${f}: model must be opus, sonnet, haiku, fable, inherit or a full ID (got ${fm.model ?? 'none'})`);
      if (!/^## Who you are/m.test(body)) errors.push(`${f}: no "Who you are" section (personality)`);
      if (!fm.personality) errors.push(`${f}: no personality field (Console list)`);
      if (!existsSync(join(root, 'knowledge', fm.name || '', 'docs')) || !existsSync(join(root, 'knowledge', fm.name || '', 'examples')))
        errors.push(`${f}: knowledge/${fm.name}/docs and examples missing`);
    }
  }
  return { agents: agents.length, skills: skills.size, errors };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = lintTeam(process.argv[2] || '.');
  console.log(`${r.agents} agents, ${r.skills} skills, ${r.errors.length} problems`);
  for (const e of r.errors) console.log('  -', e);
  process.exit(r.errors.length ? 1 : 0);
}
