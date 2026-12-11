---
name: wcag-22-aa
description: "WCAG 2.2 AA for Fanm, including the new criteria that bite this app: focus not obscured, dragging, target size, consistent help, redundant entry, accessible authentication. Use when designing, building or testing UI."
user-invocable: false
metadata:
  roster-skill: "WCAG 2.2 AA"
  lead: qa-engineer
  shared-by: "ux-designer-apple-hig, ui-designer-apple-liquid-glass, frontend-builder, copywriter"
---
# WCAG 2.2 AA

Target: **WCAG 2.2 AA** (a superset of the PRD's 2.1 AA).

New criteria that apply here:
- **2.4.11 Focus Not Obscured (AA):** the sticky header and mobile "Join free" bar must not hide focused elements: use `scroll-padding-top/bottom`.
- **2.5.7 Dragging Movements (AA):** calculator sliders get number inputs or +/− buttons; swipe cards and the story slider get prev/next buttons.
- **2.5.8 Target Size (AA):** at least 24×24 px (we use 44×44).
- **3.2.6 Consistent Help (A):** help and contact links in the same order on every page.
- **3.3.7 Redundant Entry (A):** Scorecard answers carry into onboarding.
- **3.3.8 Accessible Authentication (AA):** paste and password managers allowed; no puzzles.

Always: contrast 4.5:1 (3:1 large), visible focus, landmarks, one H1, labels on inputs, errors in text, status not by colour alone, 200% text and 320px reflow, reduced motion. Source: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
