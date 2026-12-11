# Playwright Test configuration

Source: https://playwright.dev/docs/test-configuration (fetched 2026-12-11)

- Test-runner options are **top-level**; browser/context options go in **`use`**.
- Common top-level options: `testDir`, `fullyParallel`, **`forbidOnly: !!process.env.CI`** (fail if `test.only` is left in), **`retries: process.env.CI ? 2 : 0`**, `workers`, **`globalTimeout`** (stop the whole run with a report instead of hanging), `reporter`, `projects`, **`webServer`** (`command`, `url`, `reuseExistingServer: !process.env.CI`), `outputDir`, `globalSetup`/`globalTeardown`, `timeout` (per test, **30 s default**).
- `use`: `baseURL` (then `page.goto('/')`), `trace: 'on-first-retry'`.
- Filtering: `testMatch` (default `**/*.@(spec|test).?(c|m)[jt]s?(x)`), `testIgnore`.
- `expect: { timeout: 5000 }` (web-first assertion timeout, 5 s default), `toHaveScreenshot: { maxDiffPixels }`, `toMatchSnapshot: { maxDiffPixelRatio }`.

## Fanm release-gate config rules
- CI: `forbidOnly`, `retries: 2`, `reporter: [['list'], ['html', { open: 'never' }]]`, `globalTimeout` 15 min.
- Traces only on retry in CI; locally run with `--trace off`.
- `webServer` serves the **built** app (`vite preview` or a static server), never the dev server, so the service worker matches production.
- On Deploy Previews, set `baseURL` from the `DEPLOY_PRIME_URL` and skip `webServer`.
