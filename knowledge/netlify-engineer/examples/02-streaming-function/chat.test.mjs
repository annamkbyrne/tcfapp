import test from "node:test";
import assert from "node:assert/strict";
import { makeHandler, config } from "./chat.mjs";

const frames = ["message_start", "content_block_delta", "content_block_delta", "message_stop"]
  .map((t, i) => `event: ${t}\ndata: {"type":"${t}","i":${i}}\n\n`);

function fakeUpstream(clockStep, clock) {
  return async () => new Response(new ReadableStream({
    pull(c) { const f = frames.shift(); clock.t += clockStep; f ? c.enqueue(new TextEncoder().encode(f)) : c.close(); },
  }), { headers: { "content-type": "text/event-stream" } });
}
const req = () => new Request("https://fanm.test/api/chat", { method: "POST", body: JSON.stringify({ messages: [{ role: "user", content: "hi" }] }) });

test("config routes POST /api/chat", () => assert.deepEqual(config, { path: "/api/chat", method: "POST" }));

test("passes the upstream SSE stream through with its own headers", async () => {
  const clock = { t: 0 };
  const res = await makeHandler({ fetch: fakeUpstream(1000, clock), now: () => clock.t, env: { ANTHROPIC_API_KEY: "k" } })(req());
  assert.equal(res.headers.get("content-type"), "text/event-stream");
  assert.equal(res.headers.get("cache-control"), "no-store");
  const text = await res.text();
  assert.match(text, /message_start[\s\S]*message_stop/);
  assert.doesNotMatch(text, /fanm_continue/);
});

test("stops before the 60 s streaming limit and tells the client to continue", async () => {
  frames.splice(0, frames.length, ...["message_start", "content_block_delta", "content_block_delta", "message_stop"]
    .map((t, i) => `event: ${t}\ndata: {"type":"${t}","i":${i}}\n\n`));
  const clock = { t: 0 };
  const res = await makeHandler({ fetch: fakeUpstream(30_000, clock), now: () => clock.t, deadlineMs: 50_000, env: { ANTHROPIC_API_KEY: "k" } })(req());
  const text = await res.text();
  assert.match(text, /event: fanm_continue/);
  assert.doesNotMatch(text, /message_stop/);
});
