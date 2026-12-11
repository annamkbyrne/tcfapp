# Making PWAs installable (MDN)

Source: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable (page last modified 6 Oct 2026; read 11 Dec 2026)

## Minimum requirements
- **A web app manifest**, linked from **every page**: `<link rel="manifest" href="manifest.json" />`.
- **Chromium browsers** (Chrome, Samsung Internet, Edge) require these manifest members:
  - `name` or `short_name`
  - `icons` with a **192px and a 512px** icon
  - `start_url`
  - `display` and/or `display_override`
  - `prefer_related_applications` must be `false` or absent
- **HTTPS**, or `localhost` / `127.0.0.1` for development. `file://` does not count, even though it is a "secure context".
- A service worker is **not** an installability requirement, but many PWAs use one for offline use.

## Browser support for install promotion
- **Android:** only **Chrome on devices with Google Mobile Services (GMS)** and **Samsung Internet on Samsung devices** install PWAs as **WebAPKs** (real launcher and switcher entries, listed in system settings). Firefox, Edge, Opera, and Chrome without GMS add a browser-badged home-screen shortcut instead.
- **iOS 16.3 and earlier:** install only from Safari. **iOS 16.4 and later:** install from the Share menu in Safari, Chrome, Edge, Firefox and Orion.
- Desktop: Chromium installs PWAs on all desktop OSs. Safari 17+ on macOS Sonoma has File > Add to Dock. Firefox doesn't install from a manifest.
- Chrome (desktop and Android), desktop Safari and desktop Edge also let users install **any** site as an app. A manifest makes the browser actively *promote* installation and lets us customise it.

## Our own install button
`beforeinstallprompt` fires on `window` once the browser decides the app is installable. Pattern: add our own Install button, listen for the event, call `preventDefault()`, keep the event, and call `prompt()` from the button's click handler. **This is not supported on iOS.**

## Richer install prompt
If the manifest has `description` and `screenshots`, **Android only** shows them in the install prompt.

## Launching
- `display: "standalone"` looks like a platform app with no browser UI. `"browser"` opens a normal tab.
- If a display mode isn't supported, the browser falls back through a fixed sequence. `display_override` changes that sequence.

## What this means for Fanm
- Our manifest must pass the Chromium list above (see `examples/01-manifest`).
- iOS users need our own "Share → Add to Home Screen" instructions, because iOS has no install event.
