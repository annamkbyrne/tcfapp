# Emulation: devices, media features and offline

Source: https://playwright.dev/docs/emulation (fetched 2026-12-11)

- **Devices**: `devices['iPhone 13']`, `devices['Pixel 7']`, `devices['Desktop Chrome']` from `@playwright/test` set userAgent, viewport, screen, `deviceScaleFactor`, `isMobile`, `hasTouch` and the default browser type (iPhones → WebKit).
- Override `viewport` or `isMobile` **after** spreading the device (the device defines them too).
- Pre-configured devices assume a platform; set `userAgent: undefined` to use the host's.
- **Locale & timezone**: `locale: 'en-US'`, `timezoneId: 'America/New_York'` (browser only; test runner uses `TZ`).
- **Permissions**: `permissions: ['notifications']`, `context.grantPermissions([...], { origin })`, `context.clearPermissions()`.
- **Colour scheme**: `colorScheme: 'dark' | 'light' | 'no-preference'`; `page.emulateMedia({ colorScheme })`.
- **`reducedMotion: 'reduce'`, `forcedColors: 'active'`, `contrast: 'more'`** emulate `prefers-reduced-motion`, `forced-colors`, `prefers-contrast`. (No option for `prefers-reduced-transparency`.)
- **Offline**: `use: { offline: true }` or `context.setOffline(true)`. Affects navigations, `fetch`, XHR and WebSockets through the browser's network stack (not WebRTC).
- `javaScriptEnabled: false` to test no-JS behaviour.

## Fanm matrix
| Project | Device | Why |
|---|---|---|
| `iphone` | `devices['iPhone 13']` (WebKit) | Primary audience; Safari quirks |
| `android` | `devices['Pixel 7']` (Chromium) | Install prompt and SW checks |
| `desktop` | `devices['Desktop Chrome']` | Console |
Plus a `reducedMotion: 'reduce'` + `contrast: 'more'` pass and a `colorScheme: 'dark'` pass.
