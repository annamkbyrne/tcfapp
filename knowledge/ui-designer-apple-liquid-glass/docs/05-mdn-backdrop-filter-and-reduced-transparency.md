# Glass in CSS: backdrop-filter and prefers-reduced-transparency (MDN)

Sources (fetched 2026-12-11):
- https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backdrop-filter
- https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-transparency

## backdrop-filter
- Applies filter effects (blur, saturate, brightness, contrast…) to **the area behind** an element. Only visible if the element's own background is at least partly transparent.
- Syntax: `backdrop-filter: none | <filter-function-list> | url(svg#filter)`, e.g. `blur(16px) saturate(160%)`.
- **Baseline 2024**: Chrome/Edge 76+, Firefox 103+, **Safari and iOS Safari 18+** unprefixed (older Safari needs `-webkit-backdrop-filter`; ship both).
- Creates a **containing block** for fixed/absolute descendants and a new stacking context, like `filter`. Don't put `position: fixed` children inside a glass bar expecting them to fix to the viewport.
- Animatable as a filter list, but animating blur is expensive; don't animate it on low-end phones.

## prefers-reduced-transparency
- `no-preference` | `reduce`. Set by iOS (Display & Text Size > Reduce Transparency), macOS and Windows.
- **Limited availability, experimental**: Chrome/Edge 118+, Chrome Android 118+, Samsung 25+. **Not supported in Safari or iOS Safari**, Firefox disabled by default.
- Consequence for Fanm: the iPhone user who turns on Reduce Transparency **won't** trigger this query. So:
  1. Make the default glass legible on its own (opaque-enough tint; worst-case contrast check).
  2. Also go solid under `prefers-contrast: more` and when `@supports not (backdrop-filter: blur(1px))`.
  3. Offer an in-app "Solid surfaces" setting that sets `data-surfaces="solid"` on `<html>`.
