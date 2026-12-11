# PWA worked examples

All three were run on 11 Dec 2026 (Node 22, Playwright 1.63 with Chromium) and passed. Run them from this folder.

| Example | Shows | Run | Result |
|---|---|---|---|
| `01-manifest/` | A Fanm manifest that meets MDN's Chromium installability list, real 192, 512 and maskable PNG icons, and a checker that also proves it catches a broken manifest | `node 01-manifest/check-manifest.mjs` | `PASS: manifest meets the Chromium installability list` (and the broken copy is caught: 2 problems) |
| `02-offline-service-worker/` | Precache the shell in `install`, delete old caches and `clients.claim()` in `activate`, network-first navigations, stale-while-revalidate assets, **network-only `/api/*`** | `node 02-offline-service-worker/test-offline.mjs` | 5 PASS: worker controls the page; offline reload shows the shell; `/api/ping` fails offline; the cache holds only shell files |
| `03-install-button/` | MDN's `beforeinstallprompt` pattern (hidden button, `preventDefault`, `prompt()` from a tap, live-region outcome), the iOS "Share → Add to Home Screen" hint, and no install UI when standalone | `node 03-install-button/test-install.mjs` | 10 PASS |

What "good" means here:
- The install UI is hidden by default and only appears when the platform supports it.
- The service worker never caches `/api/*`: sessions, chat, jobs and proposals must always be live.
- `sw.js` is served from the root with `Cache-Control: no-cache`, so updates are picked up.
- Every claim is tested in a real browser, not assumed.

Note: this container has only Chromium, so the iPhone case uses Playwright's `iPhone 15` profile (user agent, viewport and touch) on Chromium. Real Safari behaviour still needs the manual device matrix (`qa-engineer`).
