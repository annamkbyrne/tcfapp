// The Matcher's output tool: strict, closed schema whose resource IDs are an
// enum built from the curated list, so the model cannot invent a resource.
// Server-side checks still run on every result (defence in depth).

const NAME_RE = /^[a-zA-Z0-9_-]{1,128}$/; // from the Define tools docs

export function buildMatcherTool(resources) {
  const ids = resources.map((r) => r.id);
  const tool = {
    name: "fanm_return_matches",
    description:
      "Return up to 5 funding resources from the provided curated list that best fit the founder's answers. " +
      "Use only resource IDs from the enum; never describe a resource that is not in the list. " +
      "For each match give a one-sentence explanation tied to the founder's stated stage, location or need. " +
      "Do not promise funding or approval, and never use race or ethnicity as a reason for a match.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        matches: {
          type: "array",
          items: {
            type: "object",
            properties: {
              resource_id: { type: "string", enum: ids },
              explanation: { type: "string", description: "One sentence: why this fits, based only on the founder's answers." },
            },
            required: ["resource_id", "explanation"],
            additionalProperties: false,
          },
        },
      },
      required: ["matches"],
      additionalProperties: false,
    },
  };
  if (!NAME_RE.test(tool.name)) throw new Error("bad tool name");
  return tool;
}

const BANNED = [/\bguarantee/i, /\byou (will|'ll) (get|receive|be approved)/i, /\bapproved\b/i, /\b(race|racial|ethnicity|black|african[- ]american|hispanic|latin[ao]|white|asian)\b/i]; // a match is never explained by race

export function validateMatches(input, resources) {
  const byId = new Map(resources.map((r) => [r.id, r]));
  const errors = [];
  const clean = [];
  for (const m of input?.matches ?? []) {
    if (!byId.has(m.resource_id)) { errors.push(`unknown id ${m.resource_id}`); continue; }
    if (BANNED.some((re) => re.test(m.explanation))) { errors.push(`banned claim in ${m.resource_id}`); continue; }
    if (clean.some((c) => c.resource_id === m.resource_id)) continue; // de-dupe
    clean.push({ ...m, resource: byId.get(m.resource_id) });
  }
  return { matches: clean.slice(0, 5), errors };
}
