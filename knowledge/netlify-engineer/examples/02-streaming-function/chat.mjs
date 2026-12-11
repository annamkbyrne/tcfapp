// netlify/functions/chat.mjs (example): stream Claude's SSE to the browser.
// - Streaming functions have a 60 s limit, so stop at a deadline and emit
//   a "continue" event instead of being cut off mid-token.
// - Functions set their own headers (netlify.toml [[headers]] don't apply).
// `deps` makes it testable; in production fetch/now come from globals.

export const config = { path: "/api/chat", method: "POST" };

export function makeHandler({ fetch = globalThis.fetch, now = Date.now, deadlineMs = 50_000, env = process.env } = {}) {
  return async (req) => {
    const started = now();
    const { messages } = await req.json();
    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { authorization: `Bearer ${env.ANTHROPIC_API_KEY}`, "anthropic-version": "2026-10-21", "content-type": "application/json" },
      body: JSON.stringify({ model: "claude-sonnet-5-5", max_tokens: 2048, stream: true, messages }),
    });
    if (!upstream.ok) return Response.json({ error: "upstream", status: upstream.status }, { status: 502, headers: { "cache-control": "no-store" } });

    const reader = upstream.body.getReader();
    const enc = new TextEncoder();
    const body = new ReadableStream({
      async pull(controller) {
        if (now() - started > deadlineMs) {
          controller.enqueue(enc.encode('event: fanm_continue\ndata: {"reason":"time_limit"}\n\n'));
          await reader.cancel();
          controller.close();
          return;
        }
        const { value, done } = await reader.read();
        if (done) return controller.close();
        controller.enqueue(value); // pass bytes through untouched
      },
      cancel() { return reader.cancel(); },
    });
    return new Response(body, {
      headers: { "content-type": "text/event-stream", "cache-control": "no-store", "x-content-type-options": "nosniff" },
    });
  };
}

export default makeHandler();
