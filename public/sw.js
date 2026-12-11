/* The Fanm Collective service worker.
 * This file is a TEMPLATE. `scripts/build-sw.mjs` copies it to dist/sw.js and fills in
 * BUILD_ID and PRECACHE from the hashed build output. Do not hand-edit dist/sw.js.
 * Changes to this file go through a PR with QA's offline and update tests.
 *
 * Rules:
 *  - /api/* and /.netlify/* are never touched (network-only): no sessions, chat, jobs or Scorecard data in the cache.
 *  - Only same-origin GETs for static files are cached. No answers, names or emails are ever cached.
 *  - Offline navigation fallback only for "/", "/scorecard", "/resources" and "/partners" (all served by /index.html).
 *    Matched by url.pathname ONLY. The shell is stored under the single key "/index.html", so no URL and no
 *    query string (/?source=pwa, /resources?stage=launch) is ever a cache key (security note v1.1 Q-5).
 *  - No skipWaiting on install. The page sends "SKIP_WAITING" only when she taps Refresh.
 */
const BUILD_ID = "__BUILD_ID__";
const PRECACHE = /*PRECACHE*/ [];
const SHELL_CACHE = "fanm-shell-" + BUILD_ID;
const RUNTIME_CACHE = "fanm-runtime-v1";
const RUNTIME_MAX_ENTRIES = 60;
const APP_SHELL = "/index.html";
const OFFLINE_ROUTES = new Set(["/", "/scorecard", "/scorecard/", "/resources", "/resources/", "/partners", "/partners/"]);
const NAV_TIMEOUT_MS = 4000; // on patchy venue Wi-Fi, fall back to the cached shell after 4 s
const RUNTIME_PATHS = [/^\/assets\//, /^\/icons\//, /^\/fonts\//, /^\/manifest\.webmanifest$/];

self.addEventListener("install", (event) => {
  // Do not call skipWaiting here: a new version waits until she confirms or the app is next opened.
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      // cache: "reload" so the precache never copies a stale HTTP-cache response
      cache.addAll(PRECACHE.map((url) => new Request(url, { cache: "reload" })))
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL_CACHE, RUNTIME_CACHE]);
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith("fanm-") && !keep.has(k)).map((k) => caches.delete(k)));
      await self.clients.claim(); // first visit: control the open page so it works offline straight away
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

function timeout(ms) {
  return new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms));
}

async function trim(cache, max) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

async function handleNavigation(request) {
  const shell = await caches.open(SHELL_CACHE);
  try {
    const fresh = await Promise.race([fetch(request), timeout(NAV_TIMEOUT_MS)]);
    if (fresh.ok && fresh.headers.get("content-type")?.includes("text/html")) {
      // Keep the shell fresh under ONE key so no URL (and no query string) is stored.
      shell.put(APP_SHELL, fresh.clone()).catch(() => {});
    }
    return fresh;
  } catch {
    return (await shell.match(APP_SHELL)) || Response.error();
  }
}

async function staleWhileRevalidate(event) {
  const shell = await caches.open(SHELL_CACHE);
  const hit = await shell.match(event.request);
  if (hit) return hit; // precached and hashed: cache-first is safe
  const runtime = await caches.open(RUNTIME_CACHE);
  const cached = await runtime.match(event.request);
  const refresh = fetch(event.request).then((res) => {
    if (res.ok && res.type === "basic") {
      runtime.put(event.request, res.clone()).then(() => trim(runtime, RUNTIME_MAX_ENTRIES));
    }
    return res;
  });
  if (cached) {
    event.waitUntil(refresh.catch(() => {}));
    return cached;
  }
  return refresh;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Network-only: leave these to the browser. Never cached.
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/.netlify/")) return;
  if (url.pathname === "/sw.js") return;

  if (request.mode === "navigate") {
    if (OFFLINE_ROUTES.has(url.pathname)) event.respondWith(handleNavigation(request));
    return; // every other page goes straight to the network
  }

  if (RUNTIME_PATHS.some((re) => re.test(url.pathname))) {
    event.respondWith(staleWhileRevalidate(event));
  }
});
