# Service workers in Playwright

Source: https://playwright.dev/docs/service-workers (fetched 2026-12-11)

- **Service workers are only supported on Chromium-based browsers** in Playwright. Offline/PWA tests run in the Chromium project only; WebKit (iPhone) offline is a manual device test.
- Block them for predictable non-PWA tests: `use: { serviceWorkers: 'block' }`. Fanm keeps them **allowed** in the PWA suite and blocks them in pure UI suites.
- Get a worker: `const sw = context.waitForEvent('serviceworker'); await page.goto(...); await sw;` or `context.serviceWorkers()`.
- The `serviceworker` event fires **before the worker controls the page**. Wait for activation:
  ```js
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg.active?.state === 'activated') return;
    await new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r));
  });
  ```
  (If the worker has already activated but has not claimed the page, `controllerchange` may not fire again; check `navigator.serviceWorker.controller` too.)
- Requests the **worker** makes go through `browserContext.route()` and `context.on('request')`; `request.serviceWorker()` is set and `request.frame()` **throws**.
- Page requests answered by the worker's fetch handler have `response.fromServiceWorker() === true`, and are **not routable** from the page side.
- Known limitation: requests for an **updated** service worker script can't be routed (playwright#14711).

## Fanm checks
1. After first load, the shell is served `fromServiceWorker()`.
2. `context.setOffline(true)` + reload still renders the shell and the offline banner.
3. Requests to `/.netlify/functions/*` are never served from cache (network-only).
