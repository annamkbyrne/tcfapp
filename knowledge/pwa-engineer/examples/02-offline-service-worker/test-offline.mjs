// Proves the worker: first visit online, then offline reload still shows the shell, and /api/* is never cached.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const root = join(dirname(fileURLToPath(import.meta.url)), "site");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const server = http.createServer(async (req, res) => {
  const path = new URL(req.url, "http://x").pathname;
  if (path.startsWith("/api/")) { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"ok":true}'); }
  try {
    const body = await readFile(join(root, path === "/" ? "index.html" : path));
    res.writeHead(200, { "content-type": types[extname(path)] ?? "text/html", ...(path === "/sw.js" ? { "cache-control": "no-cache" } : {}) });
    res.end(body);
  } catch { res.writeHead(404); res.end("not found"); }
}).listen(0);
const base = `http://localhost:${server.address().port}`; // localhost counts as a secure context

const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();
let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? "PASS" : "FAIL"}: ${msg}`); if (!ok) failed++; };
try {
  await page.goto(base);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  check(true, "service worker registered and controls the page");
  check((await page.evaluate(() => fetch("/api/ping").then((r) => r.json()))).ok, "/api/ping works online");

  await context.setOffline(true);
  await page.reload();
  check(await page.getByRole("heading", { name: "Your Path" }).isVisible(), "offline reload still shows the cached shell");
  const apiOffline = await page.evaluate(() => fetch("/api/ping").then(() => "served", () => "failed"));
  check(apiOffline === "failed", "/api/* is network-only (fails offline, never served from cache)");
  const cached = await page.evaluate(async () => (await (await caches.open("shell-v1")).keys()).map((r) => new URL(r.url).pathname));
  check(!cached.some((p) => p.startsWith("/api/")), `cache holds only shell files: ${cached.join(", ")}`);
} finally {
  await browser.close();
  server.close();
}
process.exit(failed ? 1 : 0);
