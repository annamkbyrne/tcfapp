---
name: fanm-voice-microcopy
description: "The Fanm voice for all product copy and microcopy: plain, warm, no hype, stored in src/lib/copy. Use when writing any words users see."
user-invocable: false
metadata:
  roster-skill: "Fanm voice and microcopy"
  lead: copywriter
  shared-by: "ux-designer-apple-hig, content-curator"
---
# Fanm voice and microcopy

- Voice: a trusted friend who knows funding. Warm, direct, plain words. Second person ("you"). No hype, no jargon without a one-line explanation.
- Never: guarantees ("guaranteed", "you will get funded"), "first/only/#1", shaming, urgency tricks.
- Buttons say what happens: "Get my free score", "Get my free matches", "Reserve my seat".
- Errors: what happened + how to fix, kindly: "That email is missing an @ — mind checking it?"
- Empty states invite the next step; loading states say what's happening.
- Numbers: plain and sourced; dates written out (11 December 2026).
- All copy lives in `src/lib/copy/` (e.g. `landing.js`) under stable keys, so designers and builders reference keys, not strings.
- Reading level: aim for grade 7–8; short sentences; one idea per sentence.
