# Example brief (wave 3, to frontend-builder)

The expert starts with a fresh context and can't see earlier Handoffs, so the brief carries what it needs.

```
Goal: Build the Scorecard screens (8 questions → details → results) for the demo.
You own: src/features/scorecard/**, src/lib/scorecard.js. Touch nothing else.
Inputs (from earlier handoffs):
- Flow (Wren): docs/design/scorecard-flow.md. It is a full-screen modal, one question per screen, Back/Close rules, errors on empty submit.
- Visual (Sable): docs/design/scorecard-visual.md. Solid content layer, glass only on the top bar, Terracotta primary with white text.
- Copy (copywriter): import strings from src/lib/copy/scorecard.js; no inline strings.
- Acceptance (product-lead): docs/acceptance/scorecard.feature, all scenarios.
Rules: scoring exactly as PRD Part VII #13 (round(pts/24*100); ties 2,3,1,4,6,7,8,5; Q8 "Prefer not to say" = 1).
SAMPLE labels on demo data; never promise funding; no secrets or VITE_ secrets.
Done when: unit tests for scorecard.js pass; the screens meet the .feature; axe is clean in both themes.
End with the Handoff block.
```

Launch it in the same message as any other ready task. Here there are none, because wave 3 has only this task.
