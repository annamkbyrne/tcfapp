# 02 · Making the PWA installable on iPhone and Android (and when to use Capacitor)

*Researched 2026-12-11 from MDN, web.dev, WebKit and Capacitor docs. Sources are linked inline.*

## The short answer

- **Android (Chrome):** the browser offers an install prompt when the site is served over HTTPS and has a manifest with `name`/`short_name`, 192px and 512px icons, `start_url`, a standalone-type `display`, and no `prefer_related_applications: true`. We can also show our own **Install** button through `beforeinstallprompt`.
- **iPhone (iOS/iPadOS):** there is **no install prompt and no `beforeinstallprompt`**. The user installs from the **Share menu → Add to Home Screen**. From iOS 16.4 this works in Safari, Chrome, Edge, Firefox and Orion. If the manifest sets `display: standalone` (or `fullscreen`), the icon opens as an app. Otherwise it opens as a bookmark in the browser. We must **show iPhone users written instructions**.
- **Capacitor (a native wrapper) is not needed for the Fanm demo or launch.** Consider it only for App Store or Play Store presence or for native APIs the web can't reach, and know that Apple rejects apps that are just a website in a wrapper (see below).

## Installability requirements

### Manifest (Chromium: Chrome, Edge, Samsung Internet)

MDN lists these members as **required**: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable

- `name` or `short_name`
- `icons` including a **192px** and a **512px** icon
- `start_url`
- `display` and/or `display_override`. web.dev says `display` "must be one of `fullscreen`, `standalone`, `minimal-ui`, or `window-controls-overlay`" (https://web.dev/articles/install-criteria)
- `prefer_related_applications` must be `false` or absent

"If the PWA has more than one page, every page must reference the manifest" with `<link rel="manifest">` (MDN).

**HTTPS:** "it must be served using the `https` protocol, or from a local development environment using `localhost` or `127.0.0.1`" (MDN). Netlify serves HTTPS by default.

**Chrome's engagement heuristics** for showing its prompt and firing `beforeinstallprompt`: the app isn't already installed, the user has clicked or tapped the page at least once, and the user has spent at least **30 seconds** on it (web.dev). So **don't expect the prompt on first paint in a demo.** Have the user tap around first, or use the browser menu's *Install app*.

**A service worker is not required for installability** in MDN's current guide ("While not a requirement for a PWA to be installable, many PWAs use service workers to provide an offline experience"). Fanm needs one anyway because the PRD requires offline caching of saved resources, the current issue and the Path checklist.

**Richer install sheet on Android:** add `description` and `screenshots` to the manifest. "On Android only, these values will be shown in the install prompt" (MDN).

### Android specifics

"On Android, the only browsers that install PWAs as WebAPKs are: Chrome on devices with Google Mobile Services (GMS), and Samsung Internet on Samsung devices." Other browsers add "a browser-badged home-screen shortcut" (MDN). Test on Chrome on a Play-services phone.

### iOS / iPadOS specifics

From MDN and the WebKit post *Web Push for Web Apps on iOS and iPadOS* (https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/):

- "On iOS 16.4 and later, PWAs can be installed from the Share menu in Safari, Chrome, Edge, Firefox, and Orion" (MDN). The `beforeinstallprompt` custom button "is not supported on iOS" (MDN).
- A manifest with `display` set to `standalone` or `fullscreen` makes the saved icon a **Home Screen web app** that "opens like any other app… instead of opening in a browser" (WebKit).
- **Icons:** manifest icons have been supported since iOS 15.4. "If you do both, `apple-touch-icon` will take precedence over the Manifest-declared icons" (WebKit). Ship a 180×180 `apple-touch-icon` in Paper/Ink brand colors so the iPhone icon looks right.
- **Web Push on iOS works only for Home Screen web apps.** The permission request must come "in response to direct user interaction — such as tapping on a 'subscribe' button" (WebKit). The Badging API and manifest `id` are also supported from 16.4.
- Without a manifest (or the web-app meta tag), the icon is saved as a bookmark that opens in the default browser.

### Recommended manifest for Fanm (draft)

```json
{
  "id": "/",
  "name": "The Fanm Collective",
  "short_name": "Fanm",
  "description": "South Florida funding matches, a clear next step and a circle that shares.",
  "start_url": "/?source=pwa",
  "scope": "/",
  "display": "standalone",
  "background_color": "#F4EEE4",
  "theme_color": "#4A2C22",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icons/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "screenshots": [
    { "src": "/screens/scorecard-mobile.png", "sizes": "1080x1920", "type": "image/png", "form_factor": "narrow" }
  ]
}
```

Colors come from PRD Part VII (Paper `#F4EEE4`, Cocoa `#4A2C22`, the hero background). Also add `<link rel="apple-touch-icon" href="/icons/apple-touch-icon-180.png">` and `<meta name="theme-color">` for each color scheme (Day/Night editions).

## Service worker and caching plan

MDN's caching guide (https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Caching) describes three strategies:

| Strategy (MDN wording) | Use in Fanm |
|---|---|
| **Cache first** (precache at install) | The app shell: built JS/CSS, self-hosted WOFF2 fonts, icons, the offline page |
| **Cache first with cache refresh** ("also known as 'stale while revalidate'") | The current Monday Matches issue, the Learn library, the Path checklist |
| **Network first** (fall back to cache) | Live data: the opportunity count, saved resources, profile. Show a "last updated" stamp when serving from cache |

Never cache: `/api/*` Agent Console calls, auth calls, or any response that carries personal data you wouldn't want on a shared phone.

Updates: version the cache names per build and delete old caches in `activate`. When a new service worker is waiting, show a "New version available, tap to refresh" toast. This matters because **every approved agent commit redeploys the site** ([04](04-agent-console.md)), so installed users will see frequent updates.

Tooling (not researched in depth here): with the PRD's React + Vite stack, `vite-plugin-pwa` (Workbox) is the usual way to generate the manifest and service worker. The Architect agent should check its current docs before using it.

## Install UX in the app

- **Android/desktop Chromium:** listen for `beforeinstallprompt`, call `preventDefault()`, show a branded **"Add Fanm to your home screen"** button, and call `prompt()` on tap (MDN). Hide it once `appinstalled` fires or when `display-mode: standalone` matches.
- **iOS:** detect iOS Safari when not running standalone and show a one-time, dismissible bottom sheet: "Tap **Share**, then **Add to Home Screen**." Use text and an icon, not just a picture (accessibility).
- **Safe areas:** the PRD already asks for safe-area padding utilities in installed mode (`env(safe-area-inset-*)`, `viewport-fit=cover`).
- The PRD's testing checklist says the PWA must install *from the landing page*. Put the install prompt in the footer or after the Scorecard results, not in the hero.

## When you would need Capacitor instead

Capacitor is "a cross-platform native runtime" that puts a web app in a native iOS/Android container, with "a Plugin API for Swift on iOS, Java on Android" for native features (https://capacitorjs.com/docs). Reasons to use it:

1. **App Store / Play Store presence** is a business requirement. For Google Play, a PWA can also be packaged without Capacitor (MDN links "How to publish a PWA to the Google Play Store" and PWABuilder).
2. **Native capabilities the web doesn't offer on iOS**, such as reliable background tasks, deep OS integrations, or in-app purchases.
3. **iOS push for users who won't install to the Home Screen.** Web Push on iOS requires the Home Screen install.

**The Apple risk:** App Review Guideline 4.2 (Minimum Functionality) says an app "should include features, content, and UI that elevate it beyond a repackaged website", and 4.2.2 says apps "shouldn't primarily be marketing materials, advertisements, web clippings, content aggregators, or a collection of links" (https://developer.apple.com/app-store/review/guidelines/#minimum-functionality; read through a summarized fetch). A directory of funding links in a wrapper is exactly what that rule targets. A Capacitor build would need native value: push reminders for deadlines, offline package documents, a camera scan of receipts, and so on.

**Costs:** you need Xcode and Android Studio, a paid Apple Developer account, store review on every release, and two more release pipelines. That breaks the "approve in the Agent Console → Netlify redeploys in minutes" loop, because store builds don't update from a Netlify deploy (unless the wrapper only loads the live URL, which raises the 4.2 risk).

**Recommendation:** ship a PWA for the Dec 14 demo and launch. Revisit Capacitor only if (a) sponsors or members ask for store presence, or (b) iOS push without a Home Screen install becomes critical.
