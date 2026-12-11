import { describe, it, expect, vi, afterEach } from 'vitest';
import { createScorecardHandler } from '../../netlify/lib/scorecard-handler.mjs';
import { config } from '../../netlify/functions/scorecard.mjs';
import { score } from '../../src/lib/scorecard/index.js';

const URL_ = 'https://fanm.example/api/scorecard';
const ID = '0f8c2d1e-7b7a-4c55-9a0e-2a3f5d9c1b44';
const NOW = new Date('2026-12-14T18:03:11.000Z');
const ANSWERS = { 1: 'llc-ein', 2: 'business-only', 3: 'monthly', 4: 'one', 5: '2k-10k', 6: 'rough', 7: 'in-head', 8: 'prefer-not' };

function fakeStore() {
  const m = new Map();
  return {
    data: m,
    async get(key, { type } = {}) { const v = m.get(key); return v === undefined ? null : type === 'json' ? JSON.parse(v) : v; },
    async setJSON(key, value, { onlyIfNew } = {}) {
      if (onlyIfNew && m.has(key)) return { modified: false };
      m.set(key, JSON.stringify(value));
      return { modified: true, etag: String(m.size) };
    },
  };
}

function setup(store = fakeStore()) {
  const handler = createScorecardHandler({ getStore: () => store, now: () => NOW, newId: () => ID });
  return { store, handler };
}
const post = (body, { headers = {}, raw } = {}) =>
  new Request(URL_, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://fanm.example', ...headers },
    body: raw ?? JSON.stringify(body),
  });
const ctx = { requestId: 'req-1' };

afterEach(() => vi.restoreAllMocks());

async function expectCommon(res, status) {
  expect(res.status).toBe(status);
  expect(res.headers.get('cache-control')).toBe('no-store');
  expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  return res.json();
}

describe('POST /api/scorecard', () => {
  it('201: saves the minimal record and returns the computed result', async () => {
    const { store, handler } = setup();
    const body = await expectCommon(await handler(post({ answers: ANSWERS, county: 'broward' }), ctx), 201);
    const s = score(ANSWERS);
    expect(body).toEqual({ id: ID, score: s.score, stage: s.stage, stageLabel: s.stageLabel, recommendedPlan: s.recommendedPlan, topFixes: s.topFixes });
    expect([...store.data.keys()]).toEqual([`v1/2026-12/${ID}`]);
    expect(JSON.parse(store.data.get(`v1/2026-12/${ID}`))).toEqual({
      schema: 1, id: ID, createdAt: NOW.toISOString(), score: s.score, stage: s.stage,
      recommendedPlan: s.recommendedPlan, topFixes: s.topFixes, county: 'broward',
    });
  });

  it('201: county absent is stored as null', async () => {
    const { store, handler } = setup();
    await expectCommon(await handler(post({ answers: ANSWERS }), ctx), 201);
    expect(JSON.parse(store.data.get(`v1/2026-12/${ID}`)).county).toBeNull();
  });

  it('re-computes a tampered client score', async () => {
    const { store, handler } = setup();
    const body = await expectCommon(
      await handler(post({ answers: ANSWERS, county: null, score: 100, stage: 'scale', topFixes: [], recommendedPlan: 'x', total: 24 }), ctx), 201);
    const s = score(ANSWERS);
    expect(body.score).toBe(s.score);
    expect(body.score).not.toBe(100);
    expect(body.stage).toBe(s.stage);
    const rec = JSON.parse(store.data.get(`v1/2026-12/${ID}`));
    expect(rec.score).toBe(s.score);
    expect(rec.topFixes).toEqual(s.topFixes);
    expect(rec.recommendedPlan).toBe(s.recommendedPlan);
  });

  it('does not store firstName or email, nor log them', async () => {
    const { store, handler } = setup();
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await handler(post({ answers: ANSWERS, county: 'broward', firstName: 'Marie', email: 'marie@example.com' }), ctx);
    expect(res.status).toBe(201);
    const stored = store.data.get(`v1/2026-12/${ID}`);
    expect(stored).not.toMatch(/Marie|marie@|firstName|email/);
    expect(JSON.stringify(Object.keys(JSON.parse(stored)).sort())).toBe(
      JSON.stringify(['county', 'createdAt', 'id', 'recommendedPlan', 'schema', 'score', 'stage', 'topFixes']));
    expect(JSON.stringify(await res.json())).not.toMatch(/Marie|marie@/);
    const logged = JSON.stringify([...log.mock.calls, ...err.mock.calls]);
    expect(logged).not.toMatch(/Marie|marie@|broward|llc-ein/);
    expect(logged).toContain('req-1');
  });

  it('405 for GET and OPTIONS, with Allow: POST', async () => {
    const { handler } = setup();
    for (const method of ['GET', 'OPTIONS', 'PUT']) {
      const res = await handler(new Request(URL_, { method, headers: { Origin: 'https://fanm.example' } }), ctx);
      expect(res.headers.get('allow')).toBe('POST');
      expect(await expectCommon(res, 405)).toEqual({ error: 'method_not_allowed' });
    }
  });

  it('403 for wrong or missing Origin', async () => {
    const { store, handler } = setup();
    const wrong = await handler(post({ answers: ANSWERS }, { headers: { Origin: 'https://evil.example' } }), ctx);
    expect(await expectCommon(wrong, 403)).toEqual({ error: 'forbidden_origin' });
    const missing = new Request(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answers: ANSWERS }) });
    expect(await expectCommon(await handler(missing, ctx), 403)).toEqual({ error: 'forbidden_origin' });
    expect(store.data.size).toBe(0);
  });

  it('415 for a non-JSON content type', async () => {
    const { handler } = setup();
    const res = await handler(post(null, { headers: { 'Content-Type': 'text/plain' }, raw: JSON.stringify({ answers: ANSWERS }) }), ctx);
    expect(await expectCommon(res, 415)).toEqual({ error: 'unsupported_media_type' });
  });

  it('413 for a body over 2048 bytes (actual size, and declared Content-Length)', async () => {
    const { handler } = setup();
    const big = JSON.stringify({ answers: ANSWERS, pad: 'x'.repeat(2100) });
    expect(await expectCommon(await handler(post(null, { raw: big }), ctx), 413)).toEqual({ error: 'payload_too_large' });
    const declared = post(null, { raw: JSON.stringify({ answers: ANSWERS }), headers: { 'Content-Length': '5000' } });
    expect((await handler(declared, ctx)).status).toBe(413);
    // Multi-byte characters are counted as bytes, not characters.
    const multi = JSON.stringify({ answers: ANSWERS, pad: 'é'.repeat(1100) });
    expect(multi.length).toBeLessThan(2048);
    expect((await handler(post(null, { raw: multi }), ctx)).status).toBe(413);
  });

  it('400 for invalid JSON and non-object JSON', async () => {
    const { handler } = setup();
    for (const raw of ['{not json', '[]', 'null', '"x"']) {
      expect(await expectCommon(await handler(post(null, { raw }), ctx), 400)).toEqual({ error: 'invalid_json' });
    }
  });

  it('400 for missing, unknown or extra answers, naming fields only', async () => {
    const { store, handler } = setup();
    const { 3: _drop, ...missing } = ANSWERS;
    const cases = [
      [{ county: null }, ['answers']],
      [{ answers: missing }, ['answers.3']],
      [{ answers: { ...ANSWERS, 3: 'SECRET-VALUE' } }, ['answers.3']],
      [{ answers: { ...ANSWERS, 9: 'x' } }, ['answers']],
      [{ answers: { ...ANSWERS, 1: 2 } }, ['answers.1']],
      [{ answers: [] }, ['answers']],
    ];
    for (const [body, fields] of cases) {
      const out = await expectCommon(await handler(post(body), ctx), 400);
      expect(out).toEqual({ error: 'invalid_request', fields });
      expect(JSON.stringify(out)).not.toContain('SECRET-VALUE');
    }
    expect(store.data.size).toBe(0);
  });

  it('400 for a bad county', async () => {
    const { handler } = setup();
    for (const county of ['orange', 5, '', {}]) {
      expect(await expectCommon(await handler(post({ answers: ANSWERS, county }), ctx), 400)).toEqual({ error: 'invalid_request', fields: ['county'] });
    }
  });

  it('503 when the store throws, with no error text', async () => {
    const store = { async setJSON() { throw new Error('token abc123 secret failure'); } };
    const { handler } = setup(store);
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const out = await expectCommon(await handler(post({ answers: ANSWERS }), ctx), 503);
    expect(out).toEqual({ error: 'save_failed' });
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/abc123|secret/);
    expect(JSON.stringify(log.mock.calls)).toContain('blobs_write');
  });

  it('503 when the write is not applied (key already exists)', async () => {
    const store = fakeStore();
    store.data.set(`v1/2026-12/${ID}`, '{}');
    const { handler } = setup(store);
    expect(await expectCommon(await handler(post({ answers: ANSWERS }), ctx), 503)).toEqual({ error: 'save_failed' });
  });

  it('check order: method before origin before type before size before JSON', async () => {
    const { handler } = setup();
    const bad = new Request(URL_, { method: 'GET', headers: { Origin: 'https://evil.example' } });
    expect((await handler(bad, ctx)).status).toBe(405);
    const r403 = post(null, { headers: { Origin: 'https://evil.example', 'Content-Type': 'text/plain' }, raw: 'x'.repeat(5000) });
    expect((await handler(r403, ctx)).status).toBe(403);
    const r415 = post(null, { headers: { 'Content-Type': 'text/plain' }, raw: 'x'.repeat(5000) });
    expect((await handler(r415, ctx)).status).toBe(415);
    expect((await handler(post(null, { raw: 'x'.repeat(5000) }), ctx)).status).toBe(413);
  });

  it('logs only request id and status', async () => {
    const { handler } = setup();
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    await handler(post({ answers: ANSWERS }), ctx);
    expect(log.mock.calls.map((c) => JSON.parse(c[0]))).toEqual([{ fn: 'scorecard', requestId: 'req-1', status: 201 }]);
  });

  describe('hardening (threat model §6, item 12)', () => {
    it('400 for prototype-chain names as answers, a __proto__ key, and county "constructor"', async () => {
      const { store, handler } = setup();
      for (const q of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const res = await handler(post({ answers: { ...ANSWERS, [q]: 'toString' } }), ctx);
        expect(await expectCommon(res, 400)).toEqual({ error: 'invalid_request', fields: [`answers.${q}`] });
      }
      // Raw JSON so __proto__ is an own key after JSON.parse.
      const raw = JSON.stringify({ answers: ANSWERS }).replace('{"1"', '{"__proto__":{"1":"llc-ein"},"1"');
      expect((await handler(post(null, { raw }), ctx)).status).toBe(400);
      expect(await expectCommon(await handler(post({ answers: ANSWERS, county: 'constructor' }), ctx), 400))
        .toEqual({ error: 'invalid_request', fields: ['county'] });
      expect(store.data.size).toBe(0);
    });

    it('403 for Origin "null" and suffix or prefix tricks', async () => {
      const { store, handler } = setup();
      const h = createScorecardHandler({ getStore: () => store, now: () => NOW, newId: () => ID });
      const url = 'https://site.netlify.app/api/scorecard';
      for (const origin of ['null', 'https://site.netlify.app.evil.com', 'https://evil.com/https://site.netlify.app', 'http://site.netlify.app', 'https://site.netlify.app:8443', 'https://SITE.netlify.app.evil.com']) {
        const req = new Request(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify({ answers: ANSWERS }) });
        expect(await expectCommon(await h(req, ctx), 403)).toEqual({ error: 'forbidden_origin' });
      }
      expect(store.data.size).toBe(0);
      void handler;
    });

    it('413 for a streamed oversize body with no Content-Length, without reading it all', async () => {
      const { store, handler } = setup();
      let pulled = 0;
      const chunk = new TextEncoder().encode('x'.repeat(1024));
      const stream = new ReadableStream({ pull(c) { pulled++; if (pulled > 1000) c.close(); else c.enqueue(chunk); } });
      const req = new Request(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://fanm.example' }, body: stream, duplex: 'half' });
      expect(req.headers.get('content-length')).toBeNull();
      expect(await expectCommon(await handler(req, ctx), 413)).toEqual({ error: 'payload_too_large' });
      expect(pulled).toBeLessThan(10); // stopped reading soon after the cap
      expect(store.data.size).toBe(0);
    });

    it('Content-Length that is not a number is ignored; the real body size is still enforced (SPEC is silent: documented)', async () => {
      const { handler } = setup();
      const ok = post({ answers: ANSWERS }, { headers: { 'Content-Length': 'abc' } });
      expect((await handler(ok, ctx)).status).toBe(201);
      const big = post(null, { raw: JSON.stringify({ pad: 'x'.repeat(3000) }), headers: { 'Content-Length': 'abc' } });
      expect((await handler(big, ctx)).status).toBe(413);
    });

    it('no-store and nosniff on every status code', async () => {
      const { handler } = setup();
      const big = post(null, { raw: 'x'.repeat(3000) });
      const cases = [
        [201, post({ answers: ANSWERS })],
        [400, post(null, { raw: '{' })],
        [403, post({ answers: ANSWERS }, { headers: { Origin: 'null' } })],
        [405, new Request(URL_, { method: 'GET' })],
        [413, big],
        [415, post(null, { headers: { 'Content-Type': 'text/plain' }, raw: '{}' })],
      ];
      for (const [status, req] of cases) await expectCommon(await handler(req, ctx), status);
      const failing = createScorecardHandler({ getStore: () => ({ setJSON: async () => { throw new Error('x'); } }) });
      await expectCommon(await failing(post({ answers: ANSWERS }), ctx), 503);
    });

    it('stored record has exactly the 8 documented keys', async () => {
      const { store, handler } = setup();
      await handler(post({ answers: ANSWERS, county: 'palm-beach', ip: '1.2.3.4', userAgent: 'x', answersCopy: ANSWERS }), ctx);
      const rec = JSON.parse(store.data.get(`v1/2026-12/${ID}`));
      expect(Object.keys(rec).sort()).toEqual(['county', 'createdAt', 'id', 'recommendedPlan', 'schema', 'score', 'stage', 'topFixes']);
    });

    it('makes no outbound call', async () => {
      const { handler } = setup();
      const spy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('no network'));
      await handler(post({ answers: ANSWERS }), ctx);
      await handler(post({ answers: ANSWERS }, { headers: { Origin: 'null' } }), ctx);
      expect(spy).not.toHaveBeenCalled();
    });
  });

  it('exports the path and the exact rate limit config', () => {
    expect(config).toEqual({
      path: '/api/scorecard',
      rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] },
    });
  });
});
