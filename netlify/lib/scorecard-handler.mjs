import { randomUUID } from 'node:crypto';
import { score } from '../../src/lib/scorecard/index.js';
import { json } from './http.mjs';
import { scorecardKey } from './keys.mjs';
import { validateRequest } from './validate.mjs';

export const MAX_BYTES = 2048;

/** Reads the body but stops as soon as it exceeds `max` bytes. Returns null when too large. */
async function readCapped(req, max) {
  if (!req.body) return '';
  const reader = req.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) { all.set(c, off); off += c.byteLength; }
  return new TextDecoder().decode(all);
}

/**
 * POST /api/scorecard. Order (first failure wins): 405, 403, 415, 413, 400, 503, then 201.
 * Only `answers` and `county` are read; every other field (score, firstName, email...) is ignored.
 */
export function createScorecardHandler({ getStore, now = () => new Date(), newId = randomUUID }) {
  return async function handler(req, context) {
    const requestId = context?.requestId ?? 'unknown';
    const done = (status, body, extra, cause) => {
      // Log only request ID and status (plus an error name on store failure). Never bodies, IPs, Origin or UA.
      console.log(JSON.stringify({ fn: 'scorecard', requestId, status, ...(cause ? { cause } : {}) }));
      return json(status, body, extra);
    };

    if (req.method !== 'POST') return done(405, { error: 'method_not_allowed' }, { Allow: 'POST' });

    const origin = req.headers.get('origin');
    if (!origin || origin !== new URL(req.url).origin) return done(403, { error: 'forbidden_origin' });

    const type = req.headers.get('content-type') ?? '';
    if (!type.toLowerCase().startsWith('application/json')) return done(415, { error: 'unsupported_media_type' });

    const declared = req.headers.get('content-length');
    if (declared !== null && Number(declared) > MAX_BYTES) return done(413, { error: 'payload_too_large' });
    let text;
    try {
      text = await readCapped(req, MAX_BYTES);
    } catch {
      return done(400, { error: 'invalid_json' });
    }
    if (text === null) return done(413, { error: 'payload_too_large' });

    let body;
    try {
      body = JSON.parse(text);
    } catch {
      return done(400, { error: 'invalid_json' });
    }
    if (body === null || typeof body !== 'object' || Array.isArray(body)) return done(400, { error: 'invalid_json' });

    const checked = validateRequest(body);
    if (!checked.ok) return done(400, { error: 'invalid_request', fields: checked.fields });

    const result = score(checked.answers); // never trust a client score
    const createdAt = now();
    const id = newId();
    const record = {
      schema: 1,
      id,
      createdAt: createdAt.toISOString(),
      score: result.score,
      stage: result.stage,
      recommendedPlan: result.recommendedPlan,
      topFixes: result.topFixes,
      county: checked.county,
    };

    try {
      const key = scorecardKey(createdAt, id);
      const res = await getStore().setJSON(key, record, { onlyIfNew: true });
      if (res && res.modified === false) return done(503, { error: 'save_failed' }, undefined, 'blobs_conflict');
    } catch (err) {
      return done(503, { error: 'save_failed' }, undefined, `blobs_write:${err?.name ?? 'Error'}`);
    }

    return done(201, {
      id,
      score: result.score,
      stage: result.stage,
      stageLabel: result.stageLabel,
      recommendedPlan: result.recommendedPlan,
      topFixes: result.topFixes,
    });
  };
}
