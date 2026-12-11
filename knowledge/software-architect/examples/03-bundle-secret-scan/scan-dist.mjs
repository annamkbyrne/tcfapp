// Fails the build if anything secret-shaped reaches the static bundle.
// Why: Vite inlines every VITE_* value into client JS at build time (https://vite.dev/guide/env-and-mode).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const ALLOWED_VITE = ['VITE_DEMO_MODE'];
const PATTERNS = [
  ['Anthropic key', /sk-ant-[A-Za-z0-9_-]{8,}/],
  ['GitHub token', /\b(ghp|gho|ghu|ghs|github_pat)_[A-Za-z0-9_]{20,}/],
  ['Private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['scrypt hash', /scrypt\$ln=\d+/],
  ['Server env name', /\b(ANTHROPIC_API_KEY|GITHUB_TOKEN_CONSOLE|CONSOLE_PASSWORD_HASH)\b/],
];

function* files(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) yield* files(p); else yield p;
  }
}
export function scan(dir) {
  const problems = [];
  for (const p of files(dir)) {
    if (!/\.(js|mjs|css|html|json|map|webmanifest)$/.test(p)) continue;
    const text = readFileSync(p, 'utf8');
    for (const [name, re] of PATTERNS) if (re.test(text)) problems.push(`${p}: ${name}`);
    for (const m of text.matchAll(/\bVITE_[A-Z0-9_]+/g)) if (!ALLOWED_VITE.includes(m[0])) problems.push(`${p}: unexpected ${m[0]}`);
  }
  return problems;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const problems = scan(process.argv[2] || 'dist');
  problems.forEach((x) => console.log('FAIL', x));
  console.log(problems.length ? `${problems.length} problem(s)` : 'PASS: no secrets in bundle');
  process.exit(problems.length ? 1 : 0);
}
