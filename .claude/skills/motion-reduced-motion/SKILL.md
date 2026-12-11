---
name: motion-reduced-motion
description: "Motion for Fanm: purposeful transitions, glass morphing, and full reduced-motion and reduced-transparency fallbacks. Use when adding any animation or transition."
user-invocable: false
metadata:
  roster-skill: "Motion and reduced motion"
  lead: ui-designer-apple-liquid-glass
  shared-by: "ux-designer-apple-hig, frontend-builder"
---
# Motion and reduced motion

- Motion explains change: a sheet rises from its trigger, a result counts up once, a tab switch cross-fades. 150–300 ms, ease-out in and ease-in out.
- Animate only `transform` and `opacity` (Framer Motion is fine; keep it code-split).
- `@media (prefers-reduced-motion: reduce)` and Framer's `useReducedMotion`: replace movement with a short fade or none; stop the ticker and parallax; no auto-advancing carousels.
- Nothing flashes more than 3 times per second. Nothing moves for more than 5 s without a pause control.
- `prefers-reduced-transparency: reduce` (verify support): glass becomes solid.
- Test every animated screen with both settings on.
