// Self-test for scripts/scan-bundle-secrets.mjs (owner: security-engineer).
// Run: node --test scripts/scan-bundle-secrets.test.mjs
//
// Every fake key below is obviously fake (FAKE / EXAMPLE / 0000 filler) and is
// assembled from fragments at run time, so this file holds no contiguous
// key-shaped string for GitHub push protection or other scanners to trip on.

import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync, readFileSync, readdirSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { scanDir, scanText, checkBuildEnv, parseEnvFile, shannonEntropy, redact, main } from "./scan-bundle-secrets.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(HERE, "scan-bundle-secrets.mjs");
const REPO = join(HERE, "..");

const j = (...parts) => parts.join("");
const FAKE = {
  anthropic: j("sk-", "ant-", "api03-", "FAKE0EXAMPLE0KEY0NOT0REAL0", "x".repeat(20)),
  ghClassic: j("gh", "p_", "FAKE0000EXAMPLE0000NOT0REAL0000abcdef"),
  ghFine: j("github_", "pat_", "11FAKE0000_EXAMPLE0000NOTREAL0000"),
  pem: j("-----BEGIN ", "PRIVATE KEY-----\nFAKEFAKEFAKE\n-----END ", "PRIVATE KEY-----"),
  scrypt: j("scrypt$", "ln=17,r=8,p=1$", "RkFLRVNBTFQ=$", "RkFLRUhBU0g="),
  jwt: j("eyJ", "hbGciOiJIUzI1NiJ9", ".eyJ", "yb2xlIjoic2VydmljZV9yb2xlIn0", ".FAKEsignature0000NOTREAL"),
  // High-entropy but clearly labelled fake value for VITE_/assignment checks.
  entropic: j("FAKE", "q7Zp2Lk9Xw4Rt8Vb3Nm6Hj1Ys5Gd0EXAMPLE"),
};

function tempDist(files) {
  const root = mkdtempSync(join(tmpdir(), "scan-bundle-"));
  const dist = join(root, "dist");
  mkdirSync(dist);
  for (const [rel, content] of Object.entries(files)) {
    const p = join(dist, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, content);
  }
  return { root, dist, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

const CLEAN_FILES = {
  "index.html": '<!doctype html><html lang="en"><head><link rel="manifest" href="/manifest.webmanifest"></head><body><div id="root"></div><script type="module" src="/assets/index-Bx7f9QzA.js"></script></body></html>',
  "assets/index-Bx7f9QzA.js": 'const e={BASE_URL:"/",MODE:"production",DEV:!1,PROD:!0,SSR:!1,VITE_DEMO_MODE:"true"};fetch("/api/scorecard",{method:"POST",headers:{"Content-Type":"application/json"}});const t={password:!0,email:!0};',
  "assets/index-C9kd2Lw1.css": "@font-face{font-family:Jost;src:url(/assets/jost-latin-400-normal-AbC123xy.woff2) format(\"woff2\")}",
  "assets/jost-latin-400-normal-AbC123xy.woff2": Buffer.from([0x77, 0x4f, 0x46, 0x32, 0x00, 0x01, 0x00, 0x00, 0xff, 0x10]),
  "sw.js": 'const PRECACHE=["/","/index.html","/assets/index-Bx7f9QzA.js"];const VERSION="v1-3f9a2c";',
  "manifest.webmanifest": '{"name":"The Fanm Collective","start_url":"/"}',
};

test("a clean, realistic dist passes (exit 0 via main)", () => {
  const t = tempDist(CLEAN_FILES);
  try {
    const r = scanDir(t.dist);
    assert.deepEqual(r.findings, []);
    assert.equal(r.ok, true);
    assert.equal(r.files, 6);
    const out = [];
    assert.equal(main([t.dist], { env: {}, root: t.root, log: (m) => out.push(m), error: (m) => out.push(m) }), 0);
    assert.match(out.join("\n"), /OK, 6 files scanned/);
  } finally { t.cleanup(); }
});

for (const [rule, value] of [
  ["anthropic-key", FAKE.anthropic],
  ["github-classic-token", FAKE.ghClassic],
  ["github-fine-grained-pat", FAKE.ghFine],
  ["pem-block", FAKE.pem],
  ["scrypt-password-hash", FAKE.scrypt],
  ["jwt", FAKE.jwt],
]) {
  test(`detects ${rule} in a JS chunk`, () => {
    const t = tempDist({ ...CLEAN_FILES, "assets/leak-Zz9.js": `const k=${JSON.stringify(value)};` });
    try {
      const r = scanDir(t.dist);
      assert.equal(r.ok, false);
      assert.ok(r.findings.some((f) => f.rule === rule && f.file === "assets/leak-Zz9.js" && f.line === 1), JSON.stringify(r.findings));
    } finally { t.cleanup(); }
  });
}

for (const name of ["ANTHROPIC_API_KEY", "GITHUB_TOKEN", "SUPABASE_SERVICE_ROLE_KEY", "CONSOLE_PASSWORD_HASH", "NETLIFY_BLOBS_CONTEXT"]) {
  test(`detects server-only name ${name} in the bundle`, () => {
    const f = scanText(`const x=process.env.${name};`, { file: "a.js" });
    assert.ok(f.some((x) => x.rule === "server-only-env-name"), JSON.stringify(f));
  });
}

test("GITHUB_TOKEN does not double-count inside GITHUB_TOKEN_CONSOLE, but that name is flagged too", () => {
  const f = scanText("process.env.GITHUB_TOKEN_CONSOLE", { file: "a.js" }).filter((x) => x.rule === "server-only-env-name");
  assert.equal(f.length, 1);
});

test("VITE_ entries: DEMO_MODE allowed; secret-like name or high-entropy value flagged", () => {
  assert.deepEqual(scanText('{VITE_DEMO_MODE:"true"}'), []);
  const named = scanText('{VITE_ANTHROPIC_API_KEY:"short"}');
  assert.ok(named.some((x) => x.rule === "vite-secret-name" && x.detail === "VITE_ANTHROPIC_API_KEY"));
  const entropic = scanText(`{VITE_SITE_THING:"${FAKE.entropic}"}`);
  assert.ok(entropic.some((x) => x.rule === "vite-high-entropy-value" && x.detail === "VITE_SITE_THING"));
  assert.deepEqual(scanText('{VITE_SITE_NAME:"The Fanm Collective"}'), [], "low-entropy, non-secret name is fine");
});

test("secret-looking assignment with a high-entropy value is flagged; booleans and words are not", () => {
  assert.ok(scanText(`const cfg={apiKey:"${FAKE.entropic}"}`).some((x) => x.rule === "secret-assignment"));
  assert.deepEqual(scanText('const t={password:!0};const label="password";input.type="password"'), []);
});

test("binary files are scanned for key formats only", () => {
  const bin = Buffer.concat([Buffer.from([0, 1, 2, 0]), Buffer.from(FAKE.ghClassic), Buffer.from([0, 0])]);
  const t = tempDist({ ...CLEAN_FILES, "icons/icon-192.png": bin });
  try {
    const r = scanDir(t.dist);
    const hit = r.findings.find((f) => f.file === "icons/icon-192.png");
    assert.equal(hit?.rule, "github-classic-token");
    assert.equal(hit.line, null);
  } finally { t.cleanup(); }
});

test("build env: secret-named or high-entropy VITE_ vars fail; VITE_DEMO_MODE passes", () => {
  assert.deepEqual(checkBuildEnv([{ source: "process.env", vars: { VITE_DEMO_MODE: "true", PATH: "/usr/bin" } }]), []);
  const f = checkBuildEnv([{ source: ".env.local", vars: { VITE_GITHUB_TOKEN: "anything", VITE_BLOB: FAKE.entropic } }]);
  assert.deepEqual(f.map((x) => x.rule).sort(), ["env-vite-high-entropy-value", "env-vite-secret-name"]);
});

test("a secret env value that reached dist/ is caught (value from a .env file)", () => {
  const t = tempDist({ ...CLEAN_FILES, "assets/x-Q1.js": `const a="${FAKE.entropic}";` });
  try {
    writeFileSync(join(t.root, ".env.production"), `# fake\nMY_SERVICE_SECRET="${FAKE.entropic}"\n`);
    const out = [];
    const code = main([t.dist], { env: {}, root: t.root, log: (m) => out.push(m), error: (m) => out.push(m) });
    assert.equal(code, 1);
    assert.match(out.join("\n"), /env-value-in-bundle \[MY_SERVICE_SECRET from \.env\.production\]/);
  } finally { t.cleanup(); }
});

test("output never contains the matched secret value", () => {
  const t = tempDist({ ...CLEAN_FILES, "assets/leak.js": `a="${FAKE.anthropic}";b="${FAKE.ghFine}"` });
  try {
    const out = [];
    assert.equal(main([t.dist], { env: {}, root: t.root, log: (m) => out.push(m), error: (m) => out.push(m) }), 1);
    const text = out.join("\n");
    assert.ok(!text.includes(FAKE.anthropic) && !text.includes(FAKE.ghFine));
    assert.ok(!text.includes(FAKE.anthropic.slice(0, 12)));
    assert.equal(redact("abcdefgh"), "abcd… (8 chars)");
  } finally { t.cleanup(); }
});

test("missing or empty dist fails closed with exit 2", () => {
  const t = tempDist({});
  try {
    const quiet = { env: {}, root: t.root, log() {}, error() {} };
    assert.equal(main([t.dist], quiet), 2, "empty dir");
    assert.equal(main([join(t.root, "nope")], quiet), 2, "missing dir");
  } finally { t.cleanup(); }
});

test("symlinks are not followed (no escape from dist/)", () => {
  const t = tempDist(CLEAN_FILES);
  try {
    writeFileSync(join(t.root, "outside.txt"), FAKE.anthropic);
    symlinkSync(join(t.root, "outside.txt"), join(t.dist, "link.txt"));
    const r = scanDir(t.dist);
    assert.deepEqual(r.skipped, ["link.txt"]);
    assert.equal(r.ok, true);
  } finally { t.cleanup(); }
});

test("CLI end to end: exit 1 on a hit, exit 0 when clean", () => {
  const dirty = tempDist({ ...CLEAN_FILES, "assets/k.js": `x="${FAKE.ghClassic}"` });
  const clean = tempDist(CLEAN_FILES);
  try {
    // Empty env: the child must not inherit this machine's variables.
    const opts = { encoding: "utf8", env: { PATH: process.env.PATH } };
    const bad = spawnSync(process.execPath, [SCRIPT, dirty.dist], { ...opts, cwd: dirty.root });
    assert.equal(bad.status, 1, bad.stderr);
    assert.match(bad.stderr, /assets\/k\.js:1\s+github-classic-token/);
    assert.ok(!bad.stderr.includes(FAKE.ghClassic));
    const good = spawnSync(process.execPath, [SCRIPT, clean.dist], { ...opts, cwd: clean.root });
    assert.equal(good.status, 0, good.stderr);
  } finally { dirty.cleanup(); clean.cleanup(); }
});

test("no false positives on real third-party production code shipped in the bundle", (t) => {
  const rrDir = join(REPO, "node_modules/react-router/dist/production");
  const rrChunks = existsSync(rrDir) ? readdirSync(rrDir).filter((n) => /\.m?js$/.test(n)).map((n) => join(rrDir, n)) : [];
  const candidates = [
    "node_modules/react-dom/cjs/react-dom-client.production.js",
    "node_modules/react-dom/cjs/react-dom.production.js",
    "node_modules/react/cjs/react.production.js",
  ].map((p) => join(REPO, p)).concat(rrChunks).filter((p) => existsSync(p));
  if (candidates.length === 0) return t.skip("node_modules not installed");
  for (const p of candidates) {
    const f = scanText(readFileSync(p, "utf8"), { file: p });
    assert.deepEqual(f, [], p);
  }
});

test("entropy helper sanity", () => {
  assert.equal(shannonEntropy(""), 0);
  assert.equal(shannonEntropy("aaaa"), 0);
  assert.ok(shannonEntropy(FAKE.entropic) > 3.5);
  assert.deepEqual(parseEnvFile('A=1\n# c\nexport B="two"\nC=3 # note\n'), { A: "1", B: "two", C: "3" });
});
