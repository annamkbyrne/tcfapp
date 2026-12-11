---
name: apple-hig
description: "Apple Human Interface Guidelines applied to the Fanm PWA: navigation, tab bars, sheets, touch targets, clarity and deference. Use when designing screens and interactions."
user-invocable: false
metadata:
  roster-skill: "Apple Human Interface Guidelines"
  lead: ux-designer-apple-hig
  shared-by: "ui-designer-apple-liquid-glass, pwa-engineer"
---
# Apple Human Interface Guidelines (for a web app)

- **Clarity, deference, depth:** content first; controls recede; hierarchy through size, weight and layering.
- Navigation: a bottom tab bar for 3–5 top-level areas in the installed app; a top bar with a clear title and back control; sheets for focused tasks (Reserve, filters) with a visible close.
- Touch targets at least **44×44 pt** with spacing; primary actions within thumb reach.
- One primary action per screen. Destructive actions are labelled and confirmed.
- Forms: correct input types and `autocomplete`, inline validation after blur, error text next to the field, no lost input.
- Feedback for every action within 100 ms; progress for anything longer than 1 s.
- Respect system settings: Dynamic Type (support 200% text), dark mode (`fanm-dark`), reduced motion, reduced transparency.
- Standalone PWAs lack browser chrome: provide back/close and share controls yourself.
- Our brand (Fanm palette and type) replaces Apple's system look; the HIG governs behaviour and structure.
