---
name: performance-budgets
description: "Fanm performance targets: LCP under 2.5 s, FCP under 1.5 s, demo load under 3 s on venue Wi-Fi, Lighthouse 90+. Use when adding assets, dependencies or visual effects."
user-invocable: false
metadata:
  roster-skill: "Performance budgets"
  lead: pwa-engineer
  shared-by: "frontend-builder, qa-engineer, netlify-engineer, ui-designer-apple-liquid-glass"
---
# Performance budgets

Targets (PRD): **LCP < 2.5 s, FCP < 1.5 s**, landing usable in **under 3 s on venue Wi-Fi**, Lighthouse mobile **90+** in every category.

- Budget: initial JS ≤ 170 KB gzipped, hero image ≤ 150 KB (AVIF/WebP, sized `srcset`), fonts self-hosted and subset, `font-display: swap`, at most 2 font files preloaded.
- Code-split routes (`/scorecard`, `/console`). The Console code never loads on public pages.
- Glass effects cost GPU: limit `backdrop-filter` to a few small fixed surfaces, never on long scrolling lists, and test on a mid-range Android phone.
- Animate only `transform` and `opacity`.
- The service worker precaches the shell so repeat visits are instant.
- Measure on every PR: Lighthouse CI against the Deploy Preview, mobile throttling. A regression over budget blocks the merge.
