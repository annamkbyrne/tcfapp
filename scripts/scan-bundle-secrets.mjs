#!/usr/bin/env node
// Bundle secret scan (owner: security-engineer). Runs as the last step of
// `npm run build` and fails the build if anything secret-shaped is in dist/.
//
//   node scripts/scan-bundle-secrets.mjs [dir]     (default: ./dist)
//
// Exit codes: 0 clean, 1 at least one finding, 2 scan could not run
// (missing or empty dir). Any non-zero exit fails `npm run build`.
//
// What it checks (threat model: docs/security/v1-threat-model.md, T-BUNDLE):
//   1. Known key formats anywhere in dist/ (text and binary files).
//   2. Names of server-only secrets and server-only Netlify markers, which mean
//      server code or env was pulled into the client bundle.
//   3. VITE_* entries in the bundle with a secret-like name or a high-entropy value.
//   4. Secret-looking assignments with a high-entropy quoted value (text files).
//   5. The build environment: any VITE_* variable (process.env or the .env files
//      Vite loads) with a secret-like name or high-entropy value, and the literal
//      value of any secret-named env var found inside dist/.
//
// It never prints a matched value: only the file, line, rule and a redacted hint.
// Widening an allow rule here is a security change: PR plus security-engineer sign-off.

import { readFileSync, readdirSync, lstatSync, existsSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

// The only VITE_ variable v1 may use (docs/plan/v1-plan.md, Decision 8).
export const ALLOWED_VITE_VARS = new Set(["VITE_DEMO_MODE"]);

// Server-only names. Seeing one in the browser bundle means a leak or a server
// import in client code. Word boundaries keep GITHUB_TOKEN from matching inside
// GITHUB_TOKEN_CONSOLE (which is listed on its own).
const SERVER_ONLY_NAMES = [
  "ANTHROPIC_API_KEY",
  "GITHUB_TOKEN",
  "GITHUB_TOKEN_CONSOLE",
  "SUPABASE_SERVICE_ROLE_KEY",
  "CONSOLE_PASSWORD_HASH",
  "NETLIFY_AUTH_TOKEN",
  "NETLIFY_BLOBS_CONTEXT", // set only inside Functions; present if @netlify/blobs is bundled for the browser
];

// Known credential formats. Kept specific so they are safe to run over binary files.
export const KEY_PATTERNS = [
  { rule: "anthropic-key", re: /sk-ant-[A-Za-z0-9_-]{10,}/g },
  { rule: "github-classic-token", re: /\bgh[pousr]_[A-Za-z0-9]{30,}/g },
  { rule: "github-fine-grained-pat", re: /github_pat_[A-Za-z0-9_]{20,}/g },
  { rule: "pem-block", re: /-----BEGIN [A-Z0-9 ]{2,40}-----/g },
  { rule: "netlify-pat", re: /\bnfp_[A-Za-z0-9]{30,}/g },
  { rule: "aws-access-key-id", re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
  { rule: "stripe-secret-key", re: /\b(?:sk|rk)_live_[A-Za-z0-9]{16,}/g },
  { rule: "slack-token", re: /\bxox[abpors]-[A-Za-z0-9-]{10,}/g },
  { rule: "scrypt-password-hash", re: /scrypt\$ln=\d+,r=\d+,p=\d+\$/g },
  { rule: "jwt", re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g },
  {
    rule: "server-only-env-name",
    re: new RegExp(`\\b(?:${SERVER_ONLY_NAMES.join("|")})\\b`, "g"),
  },
];

const SECRET_NAME = /(KEY|TOKEN|SECRET|PASSWORD|PASSWD|PASS|HASH|PRIVATE|CREDENTIAL|AUTH|SESSION|COOKIE|SALT|PEPPER)/i;

// VITE_ entries as Vite emits them when `import.meta.env` is used whole:
// {VITE_DEMO_MODE:"true"} or "VITE_X":"..."
const VITE_ENTRY = /["']?\b(VITE_[A-Z0-9_]+)\b["']?\s*[:=]\s*(["'`])((?:(?!\2)[^\\\n]){0,500})\2/g;
const VITE_NAME = /\bVITE_[A-Z0-9_]+\b/g;

// Secret-looking assignment with a long quoted value (text files only).
const SECRET_ASSIGNMENT =
  /\b(?:api[_-]?key|apikey|secret|client[_-]?secret|access[_-]?token|auth[_-]?token|refresh[_-]?token|private[_-]?key|password|passwd|bearer)["']?\s*[:=]\s*["'`]([A-Za-z0-9_\-+/=.]{20,})["'`]/gi;

const MIN_ENTROPY_LEN = 20;
const ENTROPY_BITS = 3.5; // bits per character; random base64/hex keys sit at 4.0 to 6.0
const MIN_LEAK_VALUE_LEN = 12; // env values shorter than this are too common to search for

export function shannonEntropy(s) {
  if (!s) return 0;
  const counts = new Map();
  for (const ch of s) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  let h = 0;
  for (const n of counts.values()) {
    const p = n / s.length;
    h -= p * Math.log2(p);
  }
  return h;
}

export function looksHighEntropy(value) {
  return typeof value === "string" && value.length >= MIN_ENTROPY_LEN && shannonEntropy(value) >= ENTROPY_BITS;
}

// Never show a secret. Show only its first 4 characters and its length.
export function redact(value) {
  const s = String(value);
  return `${s.slice(0, 4)}… (${s.length} chars)`;
}

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

function isBinary(buf) {
  const n = Math.min(buf.length, 8192);
  for (let i = 0; i < n; i++) if (buf[i] === 0) return true;
  return false;
}

// Scan one file's contents. `binary` limits the scan to the specific key formats.
export function scanText(text, { file = "<text>", binary = false } = {}) {
  const findings = [];
  const add = (rule, index, value, detail) =>
    findings.push({ file, line: binary ? null : lineOf(text, index), rule, hint: redact(value), ...(detail ? { detail } : {}) });

  for (const { rule, re } of KEY_PATTERNS) {
    re.lastIndex = 0;
    for (const m of text.matchAll(re)) add(rule, m.index, m[0]);
  }
  if (binary) return findings;

  const seenViteEntries = new Set();
  for (const m of text.matchAll(VITE_ENTRY)) {
    const [, name, , value] = m;
    seenViteEntries.add(m.index);
    if (ALLOWED_VITE_VARS.has(name)) continue;
    if (SECRET_NAME.test(name)) add("vite-secret-name", m.index, value, name);
    else if (looksHighEntropy(value)) add("vite-high-entropy-value", m.index, value, name);
  }
  for (const m of text.matchAll(VITE_NAME)) {
    const name = m[0];
    if (!ALLOWED_VITE_VARS.has(name) && SECRET_NAME.test(name)) add("vite-secret-name", m.index, name, name);
  }

  for (const m of text.matchAll(SECRET_ASSIGNMENT)) {
    if (looksHighEntropy(m[1])) add("secret-assignment", m.index, m[1]);
  }
  return dedupe(findings);
}

function dedupe(findings) {
  const seen = new Set();
  return findings.filter((f) => {
    const k = `${f.file}|${f.line}|${f.rule}|${f.hint}|${f.detail ?? ""}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// Minimal parser for the .env files Vite loads. Values stay in memory only.
export function parseEnvFile(text) {
  const out = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const m = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    else v = v.replace(/\s+#.*$/, "");
    out[m[1]] = v;
  }
  return out;
}

// The files `vite build` (mode production) reads. `.env.example` is never loaded by Vite.
export const VITE_ENV_FILES = [".env", ".env.local", ".env.production", ".env.production.local"];

export function loadBuildEnv({ env = process.env, root = process.cwd() } = {}) {
  const sources = [{ source: "process.env", vars: env }];
  for (const name of VITE_ENV_FILES) {
    const p = join(root, name);
    if (existsSync(p)) sources.push({ source: name, vars: parseEnvFile(readFileSync(p, "utf8")) });
  }
  return sources;
}

// Policy check on the build environment itself.
export function checkBuildEnv(sources) {
  const findings = [];
  for (const { source, vars } of sources) {
    for (const [name, value] of Object.entries(vars)) {
      if (!name.startsWith("VITE_") || ALLOWED_VITE_VARS.has(name)) continue;
      const v = String(value ?? "");
      if (SECRET_NAME.test(name)) {
        findings.push({ file: source, line: null, rule: "env-vite-secret-name", hint: redact(name), detail: name });
      } else if (looksHighEntropy(v) || KEY_PATTERNS.some(({ re }) => new RegExp(re.source).test(v))) {
        findings.push({ file: source, line: null, rule: "env-vite-high-entropy-value", hint: redact(v), detail: name });
      }
    }
  }
  return findings;
}

// Literal values of secret-named env vars that must never appear in dist/.
export function secretValuesFrom(sources) {
  const vals = [];
  for (const { source, vars } of sources) {
    for (const [name, value] of Object.entries(vars)) {
      const v = String(value ?? "");
      if (SECRET_NAME.test(name) && v.length >= MIN_LEAK_VALUE_LEN) vals.push({ name, source, value: v });
    }
  }
  return vals;
}

function walk(dir, root, out, skipped) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    const st = lstatSync(p);
    if (st.isSymbolicLink()) {
      skipped.push(relative(root, p).split(sep).join("/"));
      continue;
    }
    if (st.isDirectory()) walk(p, root, out, skipped);
    else if (st.isFile()) out.push(p);
  }
}

export function scanDir(dir, { envSources = [] } = {}) {
  const root = resolve(dir);
  if (!existsSync(root) || !lstatSync(root).isDirectory()) {
    return { ok: false, error: `directory not found: ${dir}`, files: 0, findings: [], skipped: [] };
  }
  const files = [];
  const skipped = [];
  walk(root, root, files, skipped);
  if (files.length === 0) return { ok: false, error: `no files to scan in ${dir}`, files: 0, findings: [], skipped };

  const leakValues = secretValuesFrom(envSources);
  const findings = [...checkBuildEnv(envSources)];
  for (const p of files) {
    const rel = relative(root, p).split(sep).join("/");
    const buf = readFileSync(p);
    const binary = isBinary(buf);
    const text = buf.toString(binary ? "latin1" : "utf8");
    findings.push(...scanText(text, { file: rel, binary }));
    for (const { name, source, value } of leakValues) {
      const i = text.indexOf(value);
      if (i !== -1) {
        findings.push({ file: rel, line: binary ? null : lineOf(text, i), rule: "env-value-in-bundle", hint: redact(value), detail: `${name} from ${source}` });
      }
    }
  }
  return { ok: findings.length === 0, files: files.length, findings, skipped };
}

export function main(argv = process.argv.slice(2), { env = process.env, root = process.cwd(), log = console.log, error = console.error } = {}) {
  const dir = argv[0] ?? join(root, "dist");
  const result = scanDir(dir, { envSources: loadBuildEnv({ env, root }) });
  if (result.error) {
    error(`scan-bundle-secrets: cannot scan: ${result.error}`);
    return 2;
  }
  for (const s of result.skipped) error(`scan-bundle-secrets: warning: skipped symlink ${s}`);
  if (result.findings.length === 0) {
    log(`scan-bundle-secrets: OK, ${result.files} files scanned, no secrets found`);
    return 0;
  }
  error(`scan-bundle-secrets: FAIL, ${result.findings.length} finding(s) in ${result.files} files scanned:`);
  for (const f of result.findings) {
    const where = f.line ? `${f.file}:${f.line}` : f.file;
    error(`  ${where}  ${f.rule}${f.detail ? ` [${f.detail}]` : ""}  ${f.hint}`);
  }
  error("Remove the secret from client code or VITE_ variables. If a real key was built, treat it as leaked: revoke it first, then rotate (docs/security/v1-threat-model.md).");
  return 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = main();
}
