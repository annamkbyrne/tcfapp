# Typography (Apple HIG)

Source: https://developer.apple.com/design/human-interface-guidelines/typography (fetched 2026-12-11)

## Sizes
| Platform | Default | Minimum |
|---|---|---|
| iOS, iPadOS | 17 pt | 11 pt |
| macOS | 13 pt | 10 pt |
| visionOS | 17 pt | 12 pt |
| watchOS | 16 pt | 12 pt |

Fanm: body text in Jost at **17px** (1 CSS px ≈ 1 pt on iPhone at default zoom). Captions never under 11px; DM Mono labels at 13px+.

## Guidance
- **Avoid light font weights** (Ultralight, Thin, Light). Use Regular, Medium, Semibold, Bold. Fanm: Jost 400/500/600 only; never 300 on glass.
- **Use weight, size and colour to show hierarchy**, and keep the hierarchy at every text size.
- **Minimize the number of typefaces.** Fanm has four, each with one job: Bodoni Moda (logo only), Jost (UI/body), Playfair Display italic (editorial accents), DM Mono (numbers, labels).
- **Make sure custom fonts are legible** and **implement accessibility features for custom fonts**: system fonts support Dynamic Type and Bold Text automatically; custom fonts don't. On the web: size in `rem`, honour browser zoom, never block zoom in the viewport meta.
- **Layout adapts to all font sizes**; keep truncation to a minimum at large sizes; consider stacking inline items at large sizes.
- **Increase the size of meaningful icons as font size increases** (size icons in `em`).
