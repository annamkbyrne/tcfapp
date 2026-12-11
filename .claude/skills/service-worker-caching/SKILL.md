---
name: service-worker-caching
description: "The Fanm service worker: precached shell, runtime caching strategies, network-only for Functions, safe updates. Use when changing offline behaviour or the service worker."
user-invocable: false
metadata:
  roster-skill: "Service worker and offline caching"
  lead: pwa-engineer
  shared-by: "netlify-engineer, qa-engineer"
---
# Service worker and offline caching

- Precache the app shell (HTML, JS, CSS, fonts, icons) at install; versioned by build hash.
- Runtime: content JSON and images **stale-while-revalidate**; navigations network-first with the cached shell as fallback; `/api/*` **network-only** (never cache sessions, chat, jobs or proposals).
- Offline after one visit: shell, current issue and the Path checklist work; live data shows "last updated".
- Updates: the new worker waits; the app shows "New version available — Refresh" (polite live region); `skipWaiting` only when she taps Refresh.
- Serve `sw.js` with `Cache-Control: no-cache`. A broken worker can brick installed apps, so `sw.js` is on the Console deny-list and changes go through a PR with QA's offline and update tests.
- Keep a kill switch: a no-op worker that unregisters itself, ready to deploy.
