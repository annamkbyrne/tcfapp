---
name: native-wrapper-judgement
description: "Deciding when Fanm would need Capacitor or another native wrapper instead of a PWA, and the App Store 4.2 risk. Use when someone asks for app-store presence or a native-only API."
user-invocable: false
metadata:
  roster-skill: "Native wrapper judgement"
  lead: pwa-engineer
  shared-by: "software-architect, product-lead"
---
# Native wrapper judgement

Stay a PWA unless one of these becomes a real requirement:
- App Store or Play Store presence is a business must.
- A native-only capability: background sync beyond the web's, deep OS integration, native payments in-app, or reliable push on old iOS.

If a wrapper is needed, Capacitor gives a native shell with a plugin API around the same web code. Risk: Apple guideline **4.2** rejects apps that are not much more than a repackaged website, and 4.2.2 rules out "web clippings, content aggregators, or a collection of links". A wrapper needs real native value to pass review.

Any proposal to wrap needs `software-architect` and `product-lead` sign-off and a written cost (accounts, review cycles, two release tracks).
