// Parses the Handoff block every expert ends with (CLAUDE.md) and routes its Next lines.
const FIELDS = ['Summary', 'Files changed', 'Decisions', 'Checks', 'Open questions', 'Next'];

export function parseHandoff(text) {
  const start = text.lastIndexOf('## Handoff');
  if (start < 0) throw new Error('no Handoff block');
  const lines = text.slice(start).split('\n').slice(1);
  const out = {}; let key = null;
  for (const line of lines) {
    const m = /^([A-Za-z ]+):\s*(.*)$/.exec(line);
    if (m && FIELDS.includes(m[1])) {
      key = m[1];
      const vals = key === 'Files changed' ? m[2].split(',').map((v) => v.trim()).filter(Boolean) : (m[2] ? [m[2]] : []);
      out[key] = [...(out[key] || []), ...vals]; // Next: may repeat
    }
    else if (key && line.trim()) out[key].push(line.trim());
  }
  const missing = FIELDS.filter((f) => !(f in out));
  if (missing.length) throw new Error(`Handoff missing: ${missing.join(', ')}`);
  return out;
}

export function route(handoff, { agents, from }) {
  const next = [], problems = [];
  for (const l of handoff.Next) {
    if (/^none$/i.test(l)) continue;
    const m = /^\[?([a-z-]+)\]?\s+-\s+(.+)$/.exec(l);
    if (!m) { problems.push(`unparseable Next line: ${l}`); continue; }
    if (!agents.includes(m[1])) { problems.push(`unknown agent: ${m[1]}`); continue; }
    if (m[1] === from) { problems.push(`self-handoff from ${from}: resume it with SendMessage instead`); continue; }
    next.push({ agent: m[1], task: m[2] });
  }
  const checks = handoff.Checks.join(' ');
  const touchesSensitive = handoff['Files changed'].some((f) => /netlify\/|auth|console|session|token|headers|prompt/i.test(f));
  if (touchesSensitive && !next.some((n) => n.agent === 'security-engineer'))
    next.push({ agent: 'security-engineer', task: 'Sign-off required: change touches auth, secrets, Console, headers, data or AI', added: true });
  if (/not run/i.test(checks) && !next.some((n) => n.agent === 'qa-engineer'))
    next.push({ agent: 'qa-engineer', task: 'Checks were not run; run them before anything ships', added: true });
  const blocked = handoff['Open questions'].filter((q) => !/^none$/i.test(q));
  return { next, problems, askUser: blocked };
}
