// The only place the front end talks to the backend. v1 has one endpoint: POST /api/scorecard.
// Returns a plain result object and never throws, so the UI can always show the local score.

const TIMEOUT_MS = 10_000;

/**
 * @param {{answers: Record<string,string>, county: string|null}} body  Only these two fields are ever sent.
 * @returns {Promise<
 *   {kind:'ok', result:object} |
 *   {kind:'invalid', fields:string[]} |            // 400: she can fix it
 *   {kind:'retry', reason:'offline'|'timeout'|'busy'|'server'} |  // network, timeout, 429, 5xx
 *   {kind:'failed'}                                 // 403, 413, 415, anything else: a bug, no retry loop
 * >}
 */
export async function saveScorecard(body) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch('/api/scorecard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctl.signal,
    });
    if (res.status === 201) {
      const result = await res.json().catch(() => null);
      return result && typeof result === 'object' ? { kind: 'ok', result } : { kind: 'retry', reason: 'server' };
    }
    if (res.status === 400) {
      const data = await res.json().catch(() => ({}));
      return { kind: 'invalid', fields: Array.isArray(data.fields) ? data.fields.map(String) : [] };
    }
    if (res.status === 429) return { kind: 'retry', reason: 'busy' };
    if (res.status >= 500) return { kind: 'retry', reason: 'server' };
    return { kind: 'failed' };
  } catch (err) {
    if (err && err.name === 'AbortError') return { kind: 'retry', reason: 'timeout' };
    return { kind: 'retry', reason: 'offline' };
  } finally {
    clearTimeout(timer);
  }
}
