// Builds src/ with esbuild (code splitting, like Vite's dynamic-import chunks), then drives it in Chromium.
// Usage: node check-lazy.mjs   (needs react, react-dom, esbuild and playwright resolvable)
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const require = createRequire(import.meta.url);
const esbuild = require('esbuild');
const { chromium } = require('playwright');

const out = mkdtempSync(join(tmpdir(), 'lazy-'));
await esbuild.build({
  entryPoints: [new URL('./src/main.jsx', import.meta.url).pathname],
  bundle: true, splitting: true, format: 'esm', outdir: out, jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' }, minify: true, logLevel: 'silent',
});
const files = readdirSync(out);
const chunks = files.filter((f) => f.startsWith('Results-')); // the lazy route's own chunk
const fails = [];
const check = (ok, msg) => { console.log(ok ? 'PASS' : 'FAIL', msg); if (!ok) fails.push(msg); };
check(chunks.length >= 1, `Results is split into its own chunk (${files.join(', ')})`);

const html = '<!doctype html><html lang="en"><title>t</title><div id="root"></div><script type="module" src="/main.js"></script>';
async function run({ breakChunk }) {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const requested = [];
  let release;
  const gate = new Promise((r) => { release = r; });
  await page.route('http://app.test/**', async (route) => {
    const name = new URL(route.request().url()).pathname.slice(1) || 'index.html';
    requested.push(name);
    if (name === 'index.html') return route.fulfill({ contentType: 'text/html', body: html });
    if (chunks.includes(name)) {
      await gate; // hold the lazy chunk so the fallback is visible
      if (breakChunk) return route.abort('failed');
    }
    return route.fulfill({ contentType: 'text/javascript', body: readFileSync(join(out, name)) });
  });
  await page.goto('http://app.test/');
  await page.getByRole('heading', { name: 'Funding Readiness Scorecard' }).waitFor();
  const before = requested.filter((n) => chunks.includes(n)).length;
  await page.getByRole('button', { name: 'See my results' }).click();
  const fallback = await page.getByRole('status').textContent();
  release();
  let result;
  if (breakChunk) result = await page.getByRole('alert').textContent();
  else result = await page.getByRole('heading', { level: 1 }).textContent();
  await browser.close();
  return { before, fallback, result };
}

const ok = await run({ breakChunk: false });
check(ok.before === 0, 'the results chunk is not downloaded on first load');
check(ok.fallback === 'Loading your results…', 'Suspense fallback is announced as a status while the chunk loads');
check(ok.result.includes('Your results'), 'results screen renders after the chunk arrives');
const bad = await run({ breakChunk: true });
check(bad.result.includes("didn't load"), 'a failed chunk shows the error boundary, not a blank screen');
console.log(fails.length ? `${fails.length} failed` : 'ALL PASS');
process.exit(fails.length ? 1 : 0);
