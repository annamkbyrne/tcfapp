// Reads dist/, fills the precache list and build id into the sw.js template, writes dist/sw.js.
// Usage: node scripts/build-sw.mjs          (normal build, after `vite build`)
//        node scripts/build-sw.mjs --kill   (write the kill-switch worker instead; deploy through a PR)
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const fail = (msg) => { console.error(`build-sw: ${msg}`); process.exit(1); };

if (!existsSync(join(dist, 'index.html'))) fail('dist/index.html is missing. Run `vite build` first.');

if (process.argv.includes('--kill')) {
  writeFileSync(join(dist, 'sw.js'), readFileSync(join(root, 'src/pwa/kill-switch-sw.js')));
  console.log('build-sw: wrote the KILL SWITCH to dist/sw.js');
  process.exit(0);
}

const templatePath = existsSync(join(dist, 'sw.js')) ? join(dist, 'sw.js') : join(root, 'public/sw.js');
let source = readFileSync(templatePath, 'utf8');
if (!source.includes('__BUILD_ID__') || !source.includes('/*PRECACHE*/ []')) {
  // dist/sw.js was already processed (or the template lost its tokens): start again from the template
  source = readFileSync(join(root, 'public/sw.js'), 'utf8');
  if (!source.includes('__BUILD_ID__') || !source.includes('/*PRECACHE*/ []')) fail('public/sw.js is missing its __BUILD_ID__ / PRECACHE tokens.');
}

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const files = walk(dist).map((p) => '/' + relative(dist, p).split(sep).join('/'));

// What is worth precaching: the shell and the files it needs to render and work offline.
// Skipped on purpose: sw.js itself, source maps, legacy .woff (browsers that run a SW use .woff2),
// the large icons nothing in the page loads, and font subsets she won't need (the rest are cached at runtime if used).
const skipFont = /-(cyrillic|cyrillic-ext|greek|greek-ext|vietnamese|latin-ext|math|symbols)-/;
const precache = files
  .filter((f) => f !== '/sw.js' && f !== '/index.html')
  .filter((f) => !f.endsWith('.map') && !f.endsWith('.woff'))
  .filter((f) => !(f.endsWith('.woff2') && skipFont.test(f)))
  .filter((f) => !/^\/icons\/(maskable-512|icon-512|icon\.svg)/.test(f))
  .filter((f) => f === '/manifest.webmanifest' || /^\/(assets|icons|fonts)\//.test(f) || /\.(js|css)$/.test(f));
precache.unshift('/index.html');
precache.sort((a, b) => (a === '/index.html' ? -1 : b === '/index.html' ? 1 : a.localeCompare(b)));

// Build id = hash of the template and every precached file's bytes, so it changes only when the app does.
const hash = createHash('sha256');
hash.update(source); // a change to the worker's own logic is a new build too
for (const f of precache) { hash.update(f); hash.update(readFileSync(join(dist, f))); }
const buildId = hash.digest('hex').slice(0, 12);

const out = source
  .replace('"__BUILD_ID__"', JSON.stringify(buildId))
  .replace('/*PRECACHE*/ []', JSON.stringify(precache, null, 2));
writeFileSync(join(dist, 'sw.js'), out);

const bytes = precache.reduce((n, f) => n + statSync(join(dist, f)).size, 0);
console.log(`build-sw: ${precache.length} files precached (${(bytes / 1024).toFixed(1)} KB raw), build ${buildId}`);
