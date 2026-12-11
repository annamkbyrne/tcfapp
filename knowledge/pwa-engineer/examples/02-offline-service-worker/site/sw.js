// Fanm service worker pattern (MDN "Using Service Workers" + "Caching"):
// precache the shell in install, delete old caches in activate,
// network-first for pages, stale-while-revalidate for static files, network-only for /api/*.
const VERSION = "shell-v1";
const SHELL = ["/", "/index.html", "/app.css", "/app.js"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(SHELL)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim(); // control the already-open page so the first visit works offline afterwards
  })());
});

// The page asks for this only when the user taps "Refresh" on the update toast.
self.addEventListener("message", (event) => { if (event.data === "SKIP_WAITING") self.skipWaiting(); });

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.startsWith("/api/")) return; // network-only: never cache sessions, chat, jobs or proposals

  if (event.request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(event.request);
        (await caches.open(VERSION)).put(event.request, fresh.clone());
        return fresh;
      } catch {
        return (await caches.match(event.request)) ?? (await caches.match("/index.html"));
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const cached = await cache.match(event.request);
    const refresh = fetch(event.request).then((res) => { if (res.ok) cache.put(event.request, res.clone()); return res; });
    if (cached) { event.waitUntil(refresh.catch(() => {})); return cached; } // stale-while-revalidate
    return refresh;
  })());
});
