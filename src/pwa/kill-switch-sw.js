/* Kill switch: a no-op worker that removes itself and every Fanm cache.
 * Not served by default. To use it: `node scripts/build-sw.mjs --kill`, then deploy (through a PR).
 * Installed apps pick it up on their next update check (sw.js is served with Cache-Control: no-cache),
 * clear their caches, unregister and reload to the plain network site.
 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith("fanm-")).map((k) => caches.delete(k)));
      await self.registration.unregister();
      const clients = await self.clients.matchAll({ type: "window" });
      clients.forEach((c) => c.navigate(c.url));
    })()
  );
});
// No fetch handler: everything goes to the network.
