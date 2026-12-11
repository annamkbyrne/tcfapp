# Install prompts on iOS and Android (MDN + web.dev)

Sources:
- https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeinstallprompt_event (last modified 26 Oct 2026)
- https://web.dev/learn/pwa/installation (last updated 20 Sep 2024)

(read 11 Dec 2026)

## `beforeinstallprompt` (MDN)
- "Limited availability", not Baseline. **Supported:** Chrome 61+, Edge 79+, Opera, Chrome Android 61+, Samsung Internet 8+, WebView Android. **Not supported:** Firefox, Safari, Safari on iOS, WebView on iOS.
- It fires when the browser decides the site is installable. There is no guaranteed time, but it is usually on page load.
- The handler should keep the `BeforeInstallPromptEvent` and **reveal** the in-app install UI. That UI is **hidden by default**, because not every browser supports installation.
- `event.prompt()` shows the prompt and returns a Promise for the user's choice (`result.outcome`).
- MDN's pattern: `preventDefault()` (stops the browser's own UI on some platforms) → store the event → show the button → on click, `await installPrompt.prompt()` → clear the stored event and hide the button.

## iOS and iPadOS (web.dev)
- **There is no browser install prompt.** These apps are called *home screen web apps*. Users add them from the browser's Share menu:
  1. Open the Share menu.
  2. Tap **Add to Home Screen**.
  3. Confirm the name (the user can edit it).
  4. Tap **Add**.
- Add `<link rel="apple-touch-icon" href="/icons/ios.png">`. Without it, the home-screen icon is a **screenshot of the page**.
- Only the **standalone** display mode is supported: `minimal-ui` falls back to a browser shortcut, and `fullscreen` falls back to standalone.
- Installed apps appear on the home screen and in Spotlight, Siri Suggestions and App Library search. They lack badging and app shortcuts.

## Android (web.dev)
- Prompts vary by device and browser ("Install" or "Add to Home Screen", a mini-infobar or a detailed dialog).
- **WebAPK:** an APK minted and signed in the cloud by a trusted provider. This happens with Chrome on devices with GMS, and with Samsung Internet on Samsung devices (together, most Android users). A WebAPK gets a launcher icon, appears in Settings > Apps, can update its icon and metadata, and supports badging, shortcuts and link capturing.
- **Shortcut fallback:** Firefox, Edge, Opera, Brave, Samsung Internet on non-Samsung devices, and Chrome when minting is unavailable or the criteria aren't met. A shortcut has a browser-badged icon, no launcher entry, no install-only capabilities, and no metadata updates.
- Checking installability "can take several seconds", so it isn't available as soon as the page responds.

## Fanm install UX
- Android: our own **Install app** button, shown only after `beforeinstallprompt`. Call `prompt()` only from a tap.
- iOS: a one-time, dismissible "Share → Add to Home Screen" sheet, shown only in Safari or another supporting iOS browser and never when already standalone.
- Detect standalone mode with `matchMedia('(display-mode: standalone)')` (and `navigator.standalone` on iOS) and hide install UI there.
