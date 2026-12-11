---
name: glass-contrast
description: "Checking text contrast on translucent glass surfaces against the worst-case content behind them. Use when placing text or icons on any glass surface."
user-invocable: false
metadata:
  roster-skill: "Contrast on translucent surfaces"
  lead: ui-designer-apple-liquid-glass
  shared-by: "qa-engineer"
---
# Contrast on translucent surfaces

- Contrast on glass depends on what is behind it. Measure against the **worst case**: the lightest and the darkest content that can scroll under the surface, in both themes.
- Method: screenshot the surface over each worst-case background, sample the effective background colour behind the text, compute the ratio. Text needs 4.5:1 (3:1 for 18.66px bold / 24px regular and for icons and focus indicators).
- If it fails, in order: raise the fill opacity, add a tint layer behind the text, or use a solid surface. Never thin out text to look elegant.
- Re-check with reduced transparency on (the solid fallback must also pass) and at 200% text.
- Record the checked pairs in the component's handoff spec.
