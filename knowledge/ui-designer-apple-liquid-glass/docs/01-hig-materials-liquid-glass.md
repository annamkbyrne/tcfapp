# Materials and Liquid Glass (Apple HIG)

Source: https://developer.apple.com/design/human-interface-guidelines/materials (fetched 2026-12-11)

## What Liquid Glass is for
- Liquid Glass is a **functional layer for controls and navigation** (tab bars, sidebars, toolbars) that floats above the content layer. Content scrolls and "peeks through" underneath.
- **Don't use Liquid Glass in the content layer.** Cards, lists and article bodies use standard materials or solid fills, not glass. Glass in content creates "unnecessary complexity and a confusing visual hierarchy".
- **Use Liquid Glass effects sparingly** on custom controls. It draws attention; too much of it competes with content.

## Variants
- **regular**: the default; adapts to keep legibility over any content.
- **clear**: highly translucent. Use it **only over visually rich backgrounds** (photos, video).
- With clear glass over **bright** content, add a **dark dimming layer of 35% opacity** behind it. Over dark content, no dimming layer is needed.

## Standard materials (iOS)
- Four thicknesses: **ultraThin, thin, regular, thick**. Thicker = more opaque = better contrast for fine text.
- Choose materials by **semantic meaning**, not by the colour they seem to give; system settings (Reduce Transparency, Increase Contrast) change their look.
- Use **vibrant colours** on materials for legibility. Avoid the quaternary vibrancy level on thin and ultraThin materials: contrast is too low.

## How this maps to the Fanm web app
| HIG idea | Fanm CSS |
|---|---|
| Glass only for navigation and controls | `.glass` only on the tab bar, top bar, sheets' toolbars and floating buttons |
| Content layer is solid | Cards use Paper/Bone fills, never `backdrop-filter` |
| Thicker material for text | Bars carry text, so use ~72% opaque tint + blur, not a thin wash |
| Reduce Transparency | `@media (prefers-reduced-transparency: reduce)` → solid fill (see doc 05) |
| 35% dimming over bright media | `background: rgb(0 0 0 / .35)` scrim under clear glass on photos |
