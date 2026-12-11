// Static server for the release gate. `vite preview` cannot do what Netlify does, so this does:
//  - serves dist/ (run `npm run build` first)
//  - rewrites the exact routes in netlify.toml [[redirects]] (status 200) to /index.html, parsed from the file; no catch-all
//  - sends the headers declared in netlify.toml (parsed from the file, so the CSP under test is the real one)
//  - answers POST /api/scorecard by calling the REAL handler (netlify/lib/scorecard-handler.mjs) with an in-memory store
//  - GET /__test/records lists what the handler stored (test-only; not part of the product)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createScorecardHandler } from '../../netlify/lib/scorecard-handler.mjs';

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const DIST = process.env.E2E_DIST ? resolve(process.env.E2E_DIST) : join(ROOT, 'dist'); // E2E_DIST: a second build (demo mode off)
const PORT = Number(process.env.PORT || 4173);

if (!existsSync(join(DIST, 'index.html'))) {
  console.error(`${DIST}/index.html is missing. Run \`npm run build\` first.`);
  process.exit(1);
}

// ---- netlify.toml [[headers]] blocks (for = "...", [headers.values]) ----
function parseHeaders(toml) {
  const rules = [];
  let cur = null;
  let inValues = false;
  for (const raw of toml.split('\n')) {
    const line = raw.trim();
    if (line === '[[headers]]') { cur = { for: '', values: {} }; rules.push(cur); inValues = false; continue; }
    if (line === '[headers.values]') { inValues = true; continue; }
    if (line.startsWith('[')) { cur = null; inValues = false; continue; }
    if (!cur || !line || line.startsWith('#')) continue;
    const m = line.match(/^([A-Za-z0-9_-]+)\s*=\s*"(.*)"\s*$/);
    if (!m) continue;
    if (!inValues && m[1] === 'for') cur.for = m[2];
    else if (inValues) cur.values[m[1]] = m[2];
  }
  return rules;
}
const RULES = parseHeaders(readFileSync(join(ROOT, 'netlify.toml'), 'utf8'));
// ---- netlify.toml [[redirects]] blocks: exact 200 rewrites only (from, to, status) ----
function parseRewrites(toml) {
  const out = new Map();
  let cur = null;
  for (const raw of toml.split('\n')) {
    const line = raw.trim();
    if (line === '[[redirects]]') { cur = {}; continue; }
    if (line.startsWith('[')) { if (cur?.from && cur.to && cur.status === '200') out.set(cur.from, cur.to); cur = null; continue; }
    if (!cur || !line || line.startsWith('#')) continue;
    const m = line.match(/^(from|to|status)\s*=\s*"?([^"\s]*)"?\s*(#.*)?$/);
    if (m) cur[m[1]] = m[2];
  }
  if (cur?.from && cur.to && cur.status === '200') out.set(cur.from, cur.to);
  return out;
}
const REWRITES = parseRewrites(readFileSync(join(ROOT, 'netlify.toml'), 'utf8'));
const globToRe = (g) => new RegExp('^' + g.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
const headersFor = (path) => Object.assign({}, ...RULES.filter((r) => globToRe(r.for).test(path)).map((r) => r.values));

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8',
};

// ---- in-memory Blobs subset (get + setJSON), same shape the handler expects ----
const memory = new Map();
const store = {
  async get(key) { return memory.has(key) ? structuredClone(memory.get(key)) : null; },
  async setJSON(key, value, opts = {}) {
    if (opts.onlyIfNew && memory.has(key)) return { modified: false };
    memory.set(key, structuredClone(value));
    return { modified: true };
  },
};
const logged = [];
const realLog = console.log;
// Capture the handler's log lines so tests can check they hold no personal data. Only lines from the handler.
console.log = (...a) => { const s = a.join(' '); if (s.startsWith('{"fn":"scorecard"')) logged.push(s); else realLog(...a); };
const handler = createScorecardHandler({ getStore: () => store });

function send(res, status, headers, body) {
  res.writeHead(status, headers);
  res.end(body);
}

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks);
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const path = url.pathname;

    if (path === '/__test/records') return send(res, 200, { 'content-type': 'application/json', 'cache-control': 'no-store' }, JSON.stringify({ records: [...memory.entries()], logs: logged }));

    if (path === '/api/scorecard') {
      const body = ['GET', 'HEAD'].includes(req.method) ? undefined : await readBody(req);
      const request = new Request(url, { method: req.method, headers: req.headers, body: body?.length ? body : undefined });
      const r = await handler(request, { requestId: 'e2e' });
      const out = Buffer.from(await r.arrayBuffer());
      return send(res, r.status, Object.fromEntries(r.headers), out);
    }
    if (path.startsWith('/.netlify/') || path.startsWith('/api/')) return send(res, 404, { 'content-type': 'text/plain', ...headersFor(path) }, 'Not found');

    // SPA rules come from netlify.toml [[redirects]] (exact paths, 200 -> /index.html). No catch-all.
    let file = REWRITES.get(path) ?? (path === '/' ? '/index.html' : path);
    const abs = normalize(join(DIST, decodeURIComponent(file)));
    if (abs !== DIST && !abs.startsWith(DIST + sep)) return send(res, 400, {}, 'Bad path');
    let s = null;
    try { s = await stat(abs); } catch { /* 404 below */ }
    if (!s || !s.isFile()) return send(res, 404, { 'content-type': 'text/plain', ...headersFor(path) }, 'Not found');
    let data = await readFile(abs);
    // Test hook for AC-PWA-7: a context with cookie e2e_sw_build=<id> gets a service worker with that BUILD_ID, i.e. "a new deploy".
    if (path === '/sw.js') {
      const m = /(?:^|;\s*)e2e_sw_build=([\w-]+)/.exec(req.headers.cookie || '');
      if (m) data = Buffer.from(data.toString('utf8').replace(/const BUILD_ID = "[^"]*"/, `const BUILD_ID = "${m[1]}"`));
    }
    const type = TYPES[extname(abs)] || 'application/octet-stream';
    return send(res, 200, { 'content-type': type, ...headersFor(path), }, req.method === 'HEAD' ? undefined : data);
  } catch (err) {
    realLog('e2e server error', err?.message);
    send(res, 500, {}, 'Server error');
  }
});

server.listen(PORT, '127.0.0.1', () => realLog(`e2e server on http://127.0.0.1:${PORT} (dist, netlify.toml headers, real scorecard handler)`));
const stop = () => server.close(() => process.exit(0));
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
