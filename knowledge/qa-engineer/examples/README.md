# QA worked examples: `fanm-gate/`

One small Playwright project holds all three examples, so they run the way the real gate will.

| # | Example | File | What good looks like |
|---|---|---|---|
| 1 | Release-gate config | `fanm-gate/playwright.config.mjs` | `forbidOnly` and retries on CI, a global timeout, `webServer` serving the built app, device projects, traces only on retry |
| 2 | axe fixture, every state, both themes | `fanm-gate/tests/axe-test.mjs`, `a11y.spec.mjs` | A shared `makeAxeBuilder` with WCAG 2.2 AA tags. It checks a fingerprint, not the whole violations array, attaches the full results, and also checks the PRD hard rules |
| 3 | Service worker and offline | `fanm-gate/tests/offline.spec.mjs` | Waits for the worker to take control, checks `fromServiceWorker()`, works offline, and checks that Functions are network-only |

The app under test (`app/index.html`, `app/sw.js`, `server.mjs`) is a stand-in for `vite preview`.

## How it was run (2026-12-11)
Run with `@playwright/test` 1.63.0, `@axe-core/playwright` 4.14.1 and Chromium. node_modules was linked in from a scratch folder.

```
npx playwright test --project=android --trace off
6 passed (1.8s)
```

- **The config is valid for the iPhone project too.** `--list --project=iphone` listed the 3 non-`@pwa` tests (the `grepInvert` works). They were not run here because this sandbox has only Chromium. CI installs WebKit.
- **Negative check:** the `.catch(() => caches.match('/index.html'))` offline fallback was removed from `sw.js`. The offline test then **failed**, with `page.reload: net::ERR_FAILED`. The file was restored afterwards.

## Install for the real repo
```
npm i -D @playwright/test @axe-core/playwright
npx playwright install chromium webkit
```
