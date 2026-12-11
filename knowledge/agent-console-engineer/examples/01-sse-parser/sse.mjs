// Parse a Claude Messages SSE stream and assemble the final message.
// Handles: chunks split mid-frame, ping, text_delta, input_json_delta
// (parsed only at content_block_stop), message_delta, and error events.

export function createSseParser(onEvent) {
  let buffer = "";
  return {
    push(chunk) {
      buffer += chunk;
      let end;
      while ((end = buffer.indexOf("\n\n")) !== -1) {
        const frame = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        let name = "message";
        const data = [];
        for (const line of frame.split("\n")) {
          if (line.startsWith("event:")) name = line.slice(6).trim();
          else if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
        }
        if (data.length) onEvent(name, JSON.parse(data.join("\n")));
      }
    },
  };
}

export function createAssembler() {
  const msg = { content: [], stop_reason: null, usage: {} };
  const partialJson = new Map();
  return {
    message: msg,
    handle(name, ev) {
      switch (ev.type) {
        case "message_start":
          Object.assign(msg, ev.message, { content: [] });
          break;
        case "content_block_start":
          msg.content[ev.index] = structuredClone(ev.content_block);
          if (ev.content_block.type === "tool_use") partialJson.set(ev.index, "");
          break;
        case "content_block_delta": {
          const block = msg.content[ev.index];
          if (ev.delta.type === "text_delta") block.text += ev.delta.text;
          else if (ev.delta.type === "input_json_delta")
            partialJson.set(ev.index, partialJson.get(ev.index) + ev.delta.partial_json);
          break;
        }
        case "content_block_stop":
          if (partialJson.has(ev.index)) {
            const raw = partialJson.get(ev.index);
            msg.content[ev.index].input = raw ? JSON.parse(raw) : {};
            partialJson.delete(ev.index);
          }
          break;
        case "message_delta":
          Object.assign(msg, ev.delta);
          Object.assign(msg.usage, ev.usage);
          break;
        case "error": {
          const err = new Error(ev.error.message);
          err.type = ev.error.type;
          throw err;
        }
        // ping and message_stop need no state change
      }
    },
  };
}
