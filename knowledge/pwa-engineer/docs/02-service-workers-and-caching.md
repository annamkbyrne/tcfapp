# Service workers and caching (MDN)

Sources:
- https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Caching

(read 11 Dec 2026)

## What a service worker is
- It acts like a proxy server between the page and the network, and can answer requests from its own cache ("offline first").
- It runs off the main thread in a `ServiceWorkerGlobalScope`, with **no DOM access**.
- It needs **HTTPS** (`localhost` is allowed for development).

## Lifecycle
1. `navigator.serviceWorker.register('/sw.js')` fetches and registers the worker.
2. **`install`** is always the first event. Use it to **precache** the app shell (`event.waitUntil(cache.addAll([...]))`).
3. The **first** worker activates at once (`activate` event). Pages already open are **not** controlled until they reload, unless the worker calls `clients.claim()`.
4. **Updates:** a new version installs in the background and then **waits** while the old version still controls open pages. It activates only when those pages close, or if it calls `skipWaiting()`.
5. **`activate`** is where to delete old caches. `waitUntil()` blocks later events, so cleanup finishes before the first `fetch`.

Events: `install`, `activate`, `message`, and the functional events `fetch`, `sync` and `push`.

## Why registration fails (MDN's list)
- The page isn't a secure context (HTTPS).
- The worker path is wrong. It must be relative to the **origin**, e.g. `/sw.js`.
- The worker is on a different origin.
- The `scope` option is broader than the worker's path allows. The default scope is the worker's directory, so `/js/sw.js` controls only `/js/...` unless the `Service-Worker-Allowed` header widens it. **Serve `sw.js` from the site root.**
- The browser blocks cookies or is in private mode, etc.

## When to cache
- During `install` (**precaching**). A service worker's install is not the same as installing the PWA: it runs on the first visit even if the user never installs the app.
- In the `fetch` handler (runtime caching).
- When the user asks to save something for offline use.
- Periodically, with Periodic Background Sync.

## Strategies
| Strategy | How | Good for |
|---|---|---|
| **Cache first** | Serve from the cache; only go to the network on a miss | Static, versioned assets. Drawback: never refreshed until a new worker installs |
| **Cache first with cache refresh** ("stale while revalidate") | Serve from the cache **and** fetch in the background to refresh it | Things where speed matters and freshness matters somewhat |
| **Network first** | Try the network and update the cache; fall back to the cache if offline | Data that should be fresh but is better stale than missing |

A PWA uses different strategies for different resources.

## Cache housekeeping
- Name caches by version (`v1`, `v2`). The new worker's `install` fills the new cache while the old one is still in use.
- Delete caches not on the keep-list in `activate`.
- Browsers may evict cached data when storage limits are exceeded (rare).

## Fanm rules built on this
- Precache the shell. Content uses stale-while-revalidate. Navigations are network-first with the cached shell as fallback. **`/api/*` is network-only.**
- `skipWaiting()` runs only when the user taps "Refresh" on the update toast.
