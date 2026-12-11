---
name: screen-reader-keyboard
description: "Screen-reader and keyboard support for Fanm: VoiceOver, NVDA, focus order, focus traps and live regions. Use when building or testing interactive UI."
user-invocable: false
metadata:
  roster-skill: "Screen readers and keyboard"
  lead: qa-engineer
  shared-by: "ux-designer-apple-hig, frontend-builder, agent-console-engineer"
---
# Screen readers and keyboard

- Test with **VoiceOver** (iOS Safari and macOS) and **NVDA** (Windows, Firefox or Chrome).
- Every control is reachable and operable by keyboard, in a logical order; visible focus always.
- Dialogs and sheets: move focus in, trap it, close with Escape, return focus to the trigger.
- Scorecard: each question is a fieldset with a legend; answers are radios; progress announced ("Question 3 of 8"); results announced via a polite live region.
- Live regions (`aria-live="polite"`): calculator results, Scorecard results, chat messages (by sentence, not by token), job progress, update toast, rate-limit messages.
- Route changes move focus to the new H1 and update the document title.
- Images: meaningful `alt`, decorative `alt=""`. Icon buttons have accessible names.
- Record manual passes in `docs/qa/` with device, browser, reader and result.
