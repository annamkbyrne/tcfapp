---
name: axe-accessibility-tests
description: "Automated accessibility scans with @axe-core/playwright on every Fanm page state, in both themes. Use when adding UI or before merging."
user-invocable: false
metadata:
  roster-skill: "Automated accessibility tests (axe)"
  lead: qa-engineer
  shared-by: "frontend-builder"
---
# Automated accessibility tests (axe)

```ts
import AxeBuilder from '@axe-core/playwright';
const results = await new AxeBuilder({ page })
  .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
  .analyze();
expect(results.violations).toEqual([]);
```

- Use one shared fixture (`makeAxeBuilder`) so tags are identical everywhere. Verify the installed axe-core supports `wcag22aa`.
- Scan **each state**: mobile menu open, FAQ expanded, calculator changed, each Scorecard step, results, Reserve dialog, Console chat and proposal view, offline and error states.
- Run in `fanm-light` and `fanm-dark`, and with reduced motion.
- `exclude()` or `disableRules()` only with a linked issue.
- axe finds only some problems: manual keyboard and screen-reader passes are still required.
