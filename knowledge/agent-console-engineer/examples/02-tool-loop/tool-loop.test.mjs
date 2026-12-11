import test from "node:test";
import assert from "node:assert/strict";
import { runToolLoop, pathAllowed } from "./tool-loop.mjs";

// A scripted fake for POST /v1/messages: returns the next canned response
// and records each request so we can check the loop's message shapes.
function fakeClaude(script) {
  const calls = [];
  return {
    calls,
    callClaude: async (req) => { calls.push(structuredClone(req)); return script.shift(); },
  };
}

const repo = { "src/lib/copy/landing.js": 'export const heroTitle = "Funding, found together.";\n' };

test("read then propose: proposal stored, never committed, results shaped right", async () => {
  const fake = fakeClaude([
    { stop_reason: "tool_use", content: [
      { type: "text", text: "Let me read it." },
      { type: "tool_use", id: "toolu_a", name: "read_file", input: { path: "src/lib/copy/landing.js" } }] },
    { stop_reason: "tool_use", content: [
      { type: "tool_use", id: "toolu_b", name: "propose_change",
        input: { path: "src/lib/copy/landing.js", content: 'export const heroTitle = "Find funding, together.";\n', summary: "Warmer hero" } }] },
    { stop_reason: "end_turn", content: [{ type: "text", text: "Proposed. Review and Approve when ready." }] },
  ]);
  const proposals = [];
  const out = await runToolLoop({ callClaude: fake.callClaude, repo, proposals, system: "s", userText: "Make the hero warmer" });

  assert.equal(out.final.stop_reason, "end_turn");
  assert.equal(proposals.length, 1);
  assert.equal(proposals[0].status, "pending");
  assert.match(repo["src/lib/copy/landing.js"], /Funding, found together/); // repo untouched

  const second = fake.calls[1].messages;
  assert.equal(second[1].role, "assistant");
  assert.equal(second[1].content[1].id, "toolu_a"); // assistant content passed back unchanged
  assert.deepEqual(Object.keys(second[2].content[0]).sort(), ["content", "tool_use_id", "type"]);
  assert.equal(second[2].content[0].tool_use_id, "toolu_a");
  assert.equal(fake.calls[1].tools.length, 2); // same tools every request
});

test("a denied path comes back as is_error and nothing is proposed", async () => {
  const fake = fakeClaude([
    { stop_reason: "tool_use", content: [{ type: "tool_use", id: "toolu_x", name: "propose_change",
      input: { path: "netlify/functions/chat.mjs", content: "evil", summary: "x" } }] },
    { stop_reason: "end_turn", content: [{ type: "text", text: "I can't change that file." }] },
  ]);
  const proposals = [];
  await runToolLoop({ callClaude: fake.callClaude, repo, proposals, system: "s", userText: "edit the function" });
  const result = fake.calls[1].messages[2].content[0];
  assert.equal(result.is_error, true);
  assert.match(result.content, /not allowed/);
  assert.equal(proposals.length, 0);
});

test("loop stops at maxTurns if the model keeps calling tools", async () => {
  const forever = Array.from({ length: 10 }, (_, i) => ({ stop_reason: "tool_use",
    content: [{ type: "tool_use", id: `t${i}`, name: "read_file", input: { path: "src/nope.js" } }] }));
  const fake = fakeClaude(forever);
  await assert.rejects(runToolLoop({ callClaude: fake.callClaude, repo, proposals: [], system: "s", userText: "x", maxTurns: 3 }), /3 turns/);
});

test("allow-list", () => {
  for (const ok of ["src/App.jsx", "content/resources/sba.json", "docs/design/tokens.md"]) assert.ok(pathAllowed(ok), ok);
  for (const bad of [".claude/agents/x.md", "netlify.toml", "netlify/functions/a.mjs", ".github/workflows/ci.yml",
    "public/sw.js", "src/../netlify.toml", "/etc/passwd", "src/.env", "scripts/build.mjs", "README.md", undefined])
    assert.ok(!pathAllowed(bad), String(bad));
});
