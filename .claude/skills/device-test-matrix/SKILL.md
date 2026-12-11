---
name: device-test-matrix
description: "Manual device testing for Fanm: install and offline on real iPhone and Android phones, updates, zoom, reduced motion. Use before demos and releases."
user-invocable: false
metadata:
  roster-skill: "Manual device matrix"
  lead: qa-engineer
  shared-by: "pwa-engineer"
---
# Manual device matrix

Record each run in `docs/qa/devices-[date].md`.

| Check | iPhone (Safari, iOS 16.4+) | Android (Chrome with Play services) |
|---|---|---|
| Install | Share → Add to Home Screen; correct icon and name; opens standalone | Install button or Chrome prompt; opens as an app |
| Safe areas | Header and bottom bar clear the notch and home indicator | Same with gesture bar |
| Offline | Airplane mode after one visit: shell, current issue, Path checklist | Same |
| Update | Deploy a change → "New version available" → Refresh works | Same |
| Screen reader | VoiceOver through the Scorecard | TalkBack smoke test |
| Zoom/text | 200% text, no lost content | Same |
| Motion/transparency | Reduced motion and reduced transparency on | Remove animations on |
| Venue Wi-Fi | Landing usable in under 3 s on a throttled connection | Same |
