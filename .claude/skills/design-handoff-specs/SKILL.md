---
name: design-handoff-specs
description: "Writing design handoff specs for Fanm components and screens: tokens, states, breakpoints, edge cases, accessibility notes. Use when a design is ready to build."
user-invocable: false
metadata:
  roster-skill: "Design handoff specs"
  lead: ui-designer-apple-liquid-glass
  shared-by: "ux-designer-apple-hig, frontend-builder"
---
# Design handoff specs

One spec per component or screen in `docs/design/specs/[name].md`:
- Purpose and where it is used.
- Anatomy, with token names (colour, spacing, radius, blur, shadow), never raw values.
- States: default, hover, focus, active, disabled, loading, error, empty, offline; light and dark.
- Breakpoints: 320, 375, 768, 1024+; safe-area behaviour.
- Content: copy keys in `src/lib/copy/`, max lengths, truncation.
- Accessibility: role and accessible name, keyboard behaviour, focus order, live-region text, contrast pairs checked, target sizes.
- Motion: what moves, duration, reduced-motion fallback.
- Edge cases: long names, 200% text, no data, slow network.

`frontend-builder` builds from the spec; changes to the spec go back through the orchestrator.
