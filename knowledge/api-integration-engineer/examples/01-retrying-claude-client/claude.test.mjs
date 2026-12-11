import test from "node:test";
import assert from "node:assert/strict";
import { createClaude, backoff } from "./claude.mjs";

const ok = { id: "msg_1", type: "message", role: "assistant", content: [{ type: "text", text: "Hi" }], stop_reason: "end_turn" };
const err = (type, extra = {}) => ({ type: "error", error: { type, message: type, ...extra }, request_id: "req_test" });

function scripted(responses) {
  const seen = [];
  const fetch = async (url, init) => {
    seen.push({ url, init });
    const r = responses.shift();
    if (r instanceof Error) throw r;
    return new Response(JSON.stringify(r.body), { status: r.status, headers: r.headers ?? {} });
  };
  return { fetch, seen };
}
const noSleep = () => { const waits = []; return { waits, sleep: async (ms) => { waits.push(ms); } }; };

test("sends the documented headers and returns the message", async () => {
  const { fetch, seen } = scripted([{ status: 200, body: ok }]);
  const claude = createClaude({ apiKey: "sk-test-not-real", fetch, ...noSleep() });
  const out = await claude({ model: "claude-opus-5-5", max_tokens: 64, messages: [{ role: "user", content: "Hi" }] });
  assert.equal(out.content[0].text, "Hi");
  const h = seen[0].init.headers;
  assert.equal(h.authorization, "Bearer sk-test-not-real");
  assert.ok(h["anthropic-version"]);
  assert.equal(h["content-type"], "application/json");
});

test("529 overloaded then success: retried with backoff", async () => {
  const { fetch, seen } = scripted([{ status: 529, body: err("overloaded_error") }, { status: 200, body: ok }]);
  const s = noSleep();
  await createClaude({ apiKey: "k", fetch, ...s, random: () => 0.5 })({});
  assert.equal(seen.length, 2);
  assert.deepEqual(s.waits, [500]);
});

test("429 with retry-after waits exactly that many seconds", async () => {
  const { fetch } = scripted([{ status: 429, body: err("rate_limit_error"), headers: { "retry-after": "7" } }, { status: 200, body: ok }]);
  const s = noSleep();
  await createClaude({ apiKey: "k", fetch, ...s })({});
  assert.deepEqual(s.waits, [7000]);
});

test("spend-cap 429 is not retried", async () => {
  const { fetch, seen } = scripted([{ status: 429, body: err("rate_limit_error", { details: { error_code: "enforced_spend_limit_reached" } }) }]);
  await assert.rejects(createClaude({ apiKey: "k", fetch, ...noSleep() })({}), (e) => e.code === "enforced_spend_limit_reached" && e.requestId === "req_test");
  assert.equal(seen.length, 1);
});

test("x-should-retry: false on a 500 is obeyed", async () => {
  const { fetch, seen } = scripted([{ status: 500, body: err("api_error"), headers: { "x-should-retry": "false" } }]);
  await assert.rejects(createClaude({ apiKey: "k", fetch, ...noSleep() })({}));
  assert.equal(seen.length, 1);
});

test("400 invalid_request_error is not retried", async () => {
  const { fetch, seen } = scripted([{ status: 400, body: err("invalid_request_error") }]);
  await assert.rejects(createClaude({ apiKey: "k", fetch, ...noSleep() })({}), (e) => e.type === "invalid_request_error");
  assert.equal(seen.length, 1);
});

test("gives up after maxRetries (3 attempts total by default)", async () => {
  const { fetch, seen } = scripted([0, 1, 2].map(() => ({ status: 529, body: err("overloaded_error") })));
  await assert.rejects(createClaude({ apiKey: "k", fetch, ...noSleep() })({}), (e) => e.status === 529);
  assert.equal(seen.length, 3);
});

test("network error is retried", async () => {
  const { fetch } = scripted([new TypeError("fetch failed"), { status: 200, body: ok }]);
  assert.equal((await createClaude({ apiKey: "k", fetch, ...noSleep() })({})).id, "msg_1");
});

test("missing key fails fast", () => assert.throws(() => createClaude({ apiKey: "" }), /Functions env/));

test("backoff is capped at 8 s", () => assert.ok(backoff(10, () => 1) <= 10000 && backoff(10, () => 0.5) === 8000));
