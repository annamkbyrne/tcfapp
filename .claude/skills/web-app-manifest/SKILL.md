---
name: web-app-manifest
description: "The Fanm web app manifest and icons for installability on Android and iOS. Use when changing the manifest, icons, theme colours or start URL."
user-invocable: false
metadata:
  roster-skill: "Web app manifest and icons"
  lead: pwa-engineer
  shared-by: "ui-designer-apple-liquid-glass"
---
# Web app manifest and icons

`public/manifest.webmanifest`, linked from `index.html`:
- `id: "/"`, `name: "The Fanm Collective"`, `short_name: "Fanm"`, `start_url: "/?source=pwa"`, `scope: "/"`, `display: "standalone"`, `background_color: "#F4EEE4"`, `theme_color: "#4A2C22"`.
- Icons: 192×192 and 512×512 PNG (`purpose: "any"`) plus a 512 `maskable` icon with a safe zone. Screenshots (narrow and wide) for the richer Android install UI.
- Never `prefer_related_applications: true`.
- iOS: `<link rel="apple-touch-icon" href="/icons/apple-touch-icon-180.png">` (overrides manifest icons), `<meta name="apple-mobile-web-app-title" content="Fanm">`, `viewport-fit=cover` and safe-area padding.
- HTTPS is required (Netlify provides it). A service worker isn't required for installability but is for offline use.
- Details: `docs/02-pwa-installability.md`.
