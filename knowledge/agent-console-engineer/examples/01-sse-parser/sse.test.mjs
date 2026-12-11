import test from "node:test";
import assert from "node:assert/strict";
import { createSseParser, createAssembler } from "./sse.mjs";

// Stream copied from the shape in the Claude streaming docs, plus a tool_use block.
const STREAM = [
  'event: message_start\ndata: {"type":"message_start","message":{"id":"msg_1","type":"message","role":"assistant","content":[],"model":"claude-opus-5-5","stop_reason":null,"usage":{"input_tokens":25,"output_tokens":1}}}\n\n',
  'event: content_block_start\ndata: {"type":"content_block_start","index":0,"content_block":{"type":"text","text":""}}\n\n',
  'event: ping\ndata: {"type":"ping"}\n\n',
  'event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"Hello"}}\n\n',
  'event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"!"}}\n\n',
  'event: content_block_stop\ndata: {"type":"content_block_stop","index":0}\n\n',
  'event: content_block_start\ndata: {"type":"content_block_start","index":1,"content_block":{"type":"tool_use","id":"toolu_1","name":"read_file","input":{}}}\n\n',
  'event: content_block_delta\ndata: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":"{\\"path\\": \\"src/li"}}\n\n',
  'event: content_block_delta\ndata: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":"b/copy/landing.js\\"}"}}\n\n',
  'event: content_block_stop\ndata: {"type":"content_block_stop","index":1}\n\n',
  'event: message_delta\ndata: {"type":"message_delta","delta":{"stop_reason":"tool_use","stop_sequence":null},"usage":{"output_tokens":15}}\n\n',
  'event: message_stop\ndata: {"type":"message_stop"}\n\n',
].join("");

function run(chunks) {
  const asm = createAssembler();
  const parser = createSseParser((n, e) => asm.handle(n, e));
  for (const c of chunks) parser.push(c);
  return asm.message;
}

test("assembles text and tool input from a whole stream", () => {
  const m = run([STREAM]);
  assert.equal(m.content[0].text, "Hello!");
  assert.deepEqual(m.content[1].input, { path: "src/lib/copy/landing.js" });
  assert.equal(m.stop_reason, "tool_use");
  assert.equal(m.usage.output_tokens, 15);
});

test("same result when network chunks split frames at random points", () => {
  const chunks = [];
  for (let i = 0; i < STREAM.length; i += 7) chunks.push(STREAM.slice(i, i + 7));
  assert.deepEqual(run(chunks), run([STREAM]));
});

test("an error event mid-stream throws, it is not a normal end", () => {
  const bad = STREAM.slice(0, STREAM.indexOf("event: message_delta")) +
    'event: error\ndata: {"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}\n\n';
  assert.throws(() => run([bad]), (e) => e.type === "overloaded_error");
});
