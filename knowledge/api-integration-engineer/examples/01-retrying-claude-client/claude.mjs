// Minimal Claude Messages client for Netlify Functions, following the retry
// rules in https://platform.claude.com/docs/en/api/errors.

export class ClaudeError extends Error {
  constructor(status, body, headers) {
    super(body?.error?.message ?? `HTTP ${status}`);
    this.status = status;
    this.type = body?.error?.type;
    this.code = body?.error?.details?.error_code;
    this.requestId = headers.get("request-id") ?? body?.request_id;
  }
}

const RETRYABLE = (s) => s === 408 || s === 409 || s === 429 || s >= 500;

export function createClaude({ apiKey, version = "2026-10-21", fetch = globalThis.fetch,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)), maxRetries = 2, timeoutMs = 25_000, random = Math.random }) {
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set (Functions env only)");

  return async function messages(body) {
    for (let attempt = 0; ; attempt++) {
      let res;
      try {
        res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: { authorization: `Bearer ${apiKey}`, "anthropic-version": version, "content-type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (netErr) {
        if (attempt >= maxRetries) throw netErr;
        await sleep(backoff(attempt, random));
        continue;
      }
      const data = await res.json();
      if (res.ok) return data;

      const err = new ClaudeError(res.status, data, res.headers);
      const should = res.headers.get("x-should-retry");
      const spendCap = err.code === "enforced_spend_limit_reached";
      const retry = !spendCap && (should === "true" || (should !== "false" && RETRYABLE(res.status)));
      if (!retry || attempt >= maxRetries) throw err;

      const ra = Number(res.headers.get("retry-after"));
      await sleep(Number.isFinite(ra) && ra > 0 ? ra * 1000 : backoff(attempt, random));
    }
  };
}

// Exponential 0.5 s, 1 s, 2 s ... capped at 8 s, with +/-25% jitter.
export function backoff(attempt, random = Math.random) {
  const base = Math.min(8000, 500 * 2 ** attempt);
  return Math.round(base * (0.75 + random() * 0.5));
}
