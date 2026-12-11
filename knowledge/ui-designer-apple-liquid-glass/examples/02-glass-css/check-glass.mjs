// Loads glass.css in Chromium and checks computed styles under each user preference.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // pre-installed; in the app use @playwright/test
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const css = readFileSync(new URL('./glass.css', import.meta.url), 'utf8');
const html = `<!doctype html><style>${css}</style><nav class="glass" id="bar">Home</nav>`;
const browser = await chromium.launch();
const results = [];
async function probe(name, emulate, setup) {
  const page = await browser.newPage();
  await page.emulateMedia(emulate);
  await page.setContent(html);
  if (setup) await page.evaluate(setup);
  const s = await page.$eval('#bar', (el) => {
    const c = getComputedStyle(el);
    return { bg: c.backgroundColor, bf: c.backdropFilter, tr: c.transitionProperty };
  });
  await page.close();
  results.push([name, s]);
  return s;
}
let s = await probe('default', {});
assert.equal(s.bf, 'blur(16px) saturate(1.6)');
assert.equal(s.bg, 'rgba(244, 238, 228, 0.72)');

s = await probe('dark theme', {}, () => document.documentElement.dataset.theme = 'fanm-dark');
assert.equal(s.bg, 'rgba(22, 20, 18, 0.72)');

s = await probe('prefers-contrast: more', { contrast: 'more' });
assert.equal(s.bf, 'none'); assert.equal(s.bg, 'rgb(244, 238, 228)');

s = await probe('in-app Solid surfaces', {}, () => document.documentElement.dataset.surfaces = 'solid');
assert.equal(s.bf, 'none'); assert.equal(s.bg, 'rgb(244, 238, 228)');

s = await probe('prefers-reduced-motion', { reducedMotion: 'reduce' });
assert.equal(s.tr, 'opacity');

await browser.close();
for (const [n, v] of results) console.log('PASS', n.padEnd(24), JSON.stringify(v));
