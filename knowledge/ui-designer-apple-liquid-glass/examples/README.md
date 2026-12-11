# Sable's worked examples

All three were run on 2026-12-11 (Node 22, Playwright 1.63 Chromium).

| Example | What good looks like | Run | Result |
|---|---|---|---|
| `01-palette-contrast/` | WCAG contrast function, tested against known values, then every approved and banned Fanm pair | `node --test` | 14/14 pass |
| `02-glass-css/` | Glass only for the control layer: solid fallback first, glass inside `@supports`, solid under reduced transparency, increased contrast or the in-app setting, fades under reduced motion | `node check-glass.mjs` | 5/5 PASS |
| `03-glass-worst-case/` | Worst-case text contrast on translucent glass over anything that can scroll beneath it, and the minimum tint opacity | `node --test` | 4/4 pass |

## Measured ratios (example 01)
| Pair | Ratio | Rule |
|---|---|---|
| Ink on Paper | 15.92 | OK |
| Taupe on Paper / Bone | 6.16 / 5.38 | OK: secondary text |
| White on Terracotta | 4.88 | OK: the button rule |
| Paper (cream) on Terracotta | **4.23** | Fails: banned |
| Ochre on Forest | **4.46** | Fails: banned |
| Forest on Blush | 7.77 | Passes; banned for headings on brand grounds, not contrast |

## Glass findings (example 03)
- Ink text on a Paper glass bar needs a tint of at least **53%** opacity, and Paper text on Ink glass needs **63%**, before blur is counted. The token is set to **72%**, which covers both with headroom.
- A 30% "wash" fails. Blur alone never fixes contrast.
- Over a white photo, the HIG's 35% black scrim gives `#A6A6A6`, so the bar on top still needs a tint.

## Why there are three ways to go solid (example 02)
`prefers-reduced-transparency` doesn't work in Safari or on iOS (MDN, doc 05). So the CSS also goes solid under `prefers-contrast: more`, and through an in-app setting that sets `data-surfaces="solid"`.
