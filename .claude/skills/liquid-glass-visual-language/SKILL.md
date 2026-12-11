---
name: liquid-glass-visual-language
description: "Apple Liquid Glass style for the Fanm web app: translucent layered surfaces, depth and highlights built with CSS, with solid fallbacks. Use when designing or styling surfaces, bars, sheets and cards."
user-invocable: false
metadata:
  roster-skill: "Apple Liquid Glass visual language"
  lead: ui-designer-apple-liquid-glass
  shared-by: "frontend-builder"
---
# Apple Liquid Glass visual language (on the web)

- Glass is a **functional layer** that floats above content: navigation bars, tab bars, sheets, menus, toasts. Content (text, photos, data) stays on solid surfaces.
- Build: a semi-opaque fill from the Fanm palette (e.g. Paper `#F4EEE4` at 70–80%), `backdrop-filter: blur(16–24px) saturate(140%)`, a 1px inner highlight, a soft shadow for depth, generous corner radii that match the device curve.
- Always provide a solid fallback: `@supports not (backdrop-filter: blur(1px))` and `@media (prefers-reduced-transparency: reduce)` (verify browser support) switch to the opaque colour.
- Warm, not cold: tint glass with Paper, Bone or Cocoa; never grey-blue system glass.
- Use few layers: at most two glass surfaces visible at once, no glass on glass, no glass behind long body text.
- Text on glass must pass contrast against the **worst-case** content behind it (see `glass-contrast`).
- Motion: surfaces morph and scale from their source; honour reduced motion.
- Performance: blur only small, fixed surfaces (see `performance-budgets`).
