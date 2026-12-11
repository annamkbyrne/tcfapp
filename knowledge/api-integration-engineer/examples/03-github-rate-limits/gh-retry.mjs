// Decide how long to wait after a GitHub REST response, per
// https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api
// Returns ms to wait, or null for "do not retry".

export function githubRetryDelay({ status, headers, method = "GET", attempt = 0, nowMs = Date.now() }) {
  const h = (k) => headers[k.toLowerCase()];
  const isRateLimit = (status === 403 || status === 429) &&
    (h("retry-after") != null || h("x-ratelimit-remaining") === "0" || /rate limit/i.test(h("x-message") ?? ""));
  if (!isRateLimit) {
    if (method !== "GET") return null;          // never blindly retry writes (409/422 mean re-read)
    return status >= 500 && attempt < 2 ? 1000 * 2 ** attempt : null;
  }
  if (attempt >= 3) return null;                  // "throw an error after a specific number of retries"
  if (h("retry-after") != null) return Number(h("retry-after")) * 1000;
  if (h("x-ratelimit-remaining") === "0") return Math.max(0, Number(h("x-ratelimit-reset")) * 1000 - nowMs);
  return 60_000 * 2 ** attempt;                   // "wait for at least one minute", then exponential
}
