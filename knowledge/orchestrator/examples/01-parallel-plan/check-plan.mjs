// Validates an orchestrator plan against CLAUDE.md's rules.
import { readdirSync, readFileSync } from 'node:fs';

const PROTECTED = ['.claude/', 'netlify/', 'netlify.toml', 'scripts/', '.github/', 'public/sw.js'];
const overlaps = (a, b) => a === b || a.startsWith(b.endsWith('/') ? b : b + '/') || b.startsWith(a.endsWith('/') ? a : a + '/');

export function checkPlan(plan, agents) {
  const errors = [], seen = new Map(); // id -> wave index
  plan.waves.forEach((wave, w) => {
    for (const t of wave) {
      if (!agents.includes(t.owner)) errors.push(`${t.id}: unknown owner ${t.owner}`);
      if (t.owner === 'orchestrator') errors.push(`${t.id}: orchestrator routes, it doesn't own tasks`);
      if (seen.has(t.id)) errors.push(`${t.id}: duplicate id`);
      for (const d of t.needs) {
        if (!seen.has(d)) errors.push(`${t.id}: needs ${d}, which is not in an earlier wave`);
      }
    }
    // Disjoint files within a wave (they run at the same time).
    for (let i = 0; i < wave.length; i++) for (let j = i + 1; j < wave.length; j++)
      for (const a of wave[i].files) for (const b of wave[j].files)
        if (overlaps(a, b)) errors.push(`wave ${w + 1}: ${wave[i].id} and ${wave[j].id} both touch ${a}`);
    // A task with every dependency met belongs in the earliest possible wave (max parallelism).
    for (const t of wave) {
      const earliest = t.needs.length ? Math.max(...t.needs.map((d) => seen.get(d) ?? w)) + 1 : 0;
      if (earliest < w) errors.push(`${t.id}: could start in wave ${earliest + 1}, not ${w + 1}`);
    }
    for (const t of wave) seen.set(t.id, w);
  });
  const protectedTouches = plan.waves.flat().flatMap((t) => t.files.filter((f) => PROTECTED.some((p) => overlaps(f, p))).map((f) => `${t.id}:${f}`));
  return { ok: errors.length === 0, errors, protectedTouches };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const agents = readdirSync(process.argv[3]).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
  const r = checkPlan(JSON.parse(readFileSync(process.argv[2], 'utf8')), agents);
  console.log(JSON.stringify(r, null, 2));
  process.exit(r.ok ? 0 : 1);
}
