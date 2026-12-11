// Reads the compiled CSS, pulls each theme's tokens and checks every colour/-content pair at 4.5:1.
import { readFileSync } from 'node:fs';
import { contrast } from '../../../ui-designer-apple-liquid-glass/examples/01-palette-contrast/contrast.mjs';

const css = readFileSync(process.argv[2], 'utf8');
const problems = [];
for (const theme of ['fanm-light', 'fanm-dark']) {
  const block = new RegExp(`\\[data-theme=["']?${theme}["']?\\]\\s*\\{([^}]*)\\}`).exec(css);
  if (!block) { problems.push(`${theme}: not found in output`); continue; }
  const vars = Object.fromEntries([...block[1].matchAll(/--color-([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const toHex = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v : null);
  for (const name of ['base-100', 'base-200', 'primary', 'secondary', 'accent', 'neutral', 'info', 'success', 'warning', 'error']) {
    const bg = toHex(vars[name]), fg = toHex(vars[name.startsWith('base') ? 'base-content' : `${name}-content`]);
    if (!bg || !fg) { problems.push(`${theme} ${name}: missing or non-hex (${vars[name]}, ${fg})`); continue; }
    const r = contrast(fg, bg);
    console.log(`${theme.padEnd(10)} ${name.padEnd(9)} ${r.toFixed(2)}:1 ${r >= 4.5 ? 'ok' : 'FAIL'}`);
    if (r < 4.5) problems.push(`${theme} ${name}: ${r.toFixed(2)}:1`);
  }
}
if (!/prefers-color-scheme:\s*dark/.test(css)) problems.push('fanm-dark is not wired to prefers-color-scheme');
if (!/\.btn-primary|btn-primary/.test(css)) problems.push('btn-primary not generated');
problems.forEach((p) => console.log('FAIL', p));
console.log(problems.length ? `${problems.length} problem(s)` : 'PASS');
process.exit(problems.length ? 1 : 0);
