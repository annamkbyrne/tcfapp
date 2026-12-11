import test from "node:test";
import assert from "node:assert/strict";
import { buildMatcherTool, validateMatches } from "./matcher-tool.mjs";

const resources = [
  { id: "sample-sba-microloan", name: "SAMPLE SBA Microloan intermediary", sample: true },
  { id: "sample-fl-sbdc", name: "SAMPLE Florida SBDC advising", sample: true },
  { id: "sample-pitch-grant", name: "SAMPLE local pitch competition", sample: true },
];

test("tool is strict, closed, and enumerates only curated IDs", () => {
  const t = buildMatcherTool(resources);
  assert.equal(t.strict, true);
  assert.equal(t.input_schema.additionalProperties, false);
  const item = t.input_schema.properties.matches.items;
  assert.equal(item.additionalProperties, false);
  assert.deepEqual(item.properties.resource_id.enum, resources.map((r) => r.id));
  assert.ok(t.description.split(". ").length >= 3, "docs: 3-4+ sentence description");
  assert.doesNotThrow(() => JSON.parse(JSON.stringify(t)));
});

test("validator drops unknown IDs, banned claims and duplicates", () => {
  const out = validateMatches({ matches: [
    { resource_id: "sample-sba-microloan", explanation: "You said you need under $50k to buy equipment." },
    { resource_id: "made-up-fund", explanation: "Great fit." },
    { resource_id: "sample-pitch-grant", explanation: "You are guaranteed to win this grant." },
    { resource_id: "sample-fl-sbdc", explanation: "Eligible because you are Black." },
    { resource_id: "sample-sba-microloan", explanation: "dupe" },
  ]}, resources);
  assert.deepEqual(out.matches.map((m) => m.resource_id), ["sample-sba-microloan"]);
  assert.equal(out.errors.length, 3);
  assert.ok(out.matches[0].resource.sample, "demo data keeps its SAMPLE flag");
});
