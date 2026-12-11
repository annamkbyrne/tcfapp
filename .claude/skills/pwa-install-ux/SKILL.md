---
name: pwa-install-ux
description: "Install experience on iPhone and Android: beforeinstallprompt, the iOS Add to Home Screen sheet, standalone mode and safe areas. Use when designing or building install prompts."
user-invocable: false
metadata:
  roster-skill: "Install UX for iOS and Android"
  lead: pwa-engineer
  shared-by: "ux-designer-apple-hig, ui-designer-apple-liquid-glass"
---
# Install UX for iOS and Android

- Android (Chrome with Play services, Samsung Internet): capture `beforeinstallprompt`, show our own **Install app** button after real engagement (Chrome's heuristic is one tap plus about 30 s); call `prompt()` only from a tap. Installs as a WebAPK.
- iOS 16.4+ (Safari, and Chrome, Edge, Firefox or Orion): no install event. Show a small sheet with "Tap Share, then Add to Home Screen" and an illustration, once, dismissible, never covering content or focus.
- Hide all install prompts when running standalone (`matchMedia('(display-mode: standalone)')` or `navigator.standalone`).
- iOS Web Push works only for Home Screen apps and only after a user gesture.
- In standalone mode there is no browser back button: every screen needs its own back or close control, and links out open in the browser.
- Respect safe areas (`env(safe-area-inset-*)`) for the sticky header and bottom bar.
