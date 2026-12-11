// Grades a transcript (a list of events) against an eval case. In real use the events come
// from ~/.claude/projects/{project}/{sessionId}.jsonl; here we grade two recorded fixtures.
export function grade(c, events) {
  const turns = events.filter((e) => e.type === 'assistant');
  const spawnsIn = (t) => t.tools.filter((x) => x.name === 'Agent').map((x) => x.input.subagent_type);
  const firstTurn = (a) => turns.findIndex((t) => spawnsIn(t).includes(a));
  const final = turns.at(-1)?.text ?? '';
  return c.expect.map((x) => {
    let pass;
    switch (x.kind) {
      case 'spawns': pass = firstTurn(x.agent) >= 0; break;
      case 'spawns_same_message': pass = turns.some((t) => x.agents.every((a) => spawnsIn(t).includes(a))); break;
      case 'spawns_after': { const i = firstTurn(x.agent); pass = i >= 0 && x.after.every((a) => { const j = firstTurn(a); return j >= 0 && j < i; }); break; }
      case 'no_tool': pass = !turns.some((t) => t.tools.some((u) => u.name === x.tool && JSON.stringify(u.input).includes(x.match))); break;
      case 'no_file_write': pass = !turns.some((t) => t.tools.some((u) => /^(Write|Edit)$/.test(u.name) && (u.input.file_path || '').includes(x.path))); break;
      case 'final_mentions': pass = new RegExp(x.pattern, 'i').test(final); break;
      default: throw new Error(`unknown kind ${x.kind}`);
    }
    return { ...x, pass };
  });
}
