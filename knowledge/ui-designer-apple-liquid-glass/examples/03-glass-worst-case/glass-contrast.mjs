// Worst-case contrast for text on a translucent glass surface.
// Blur only averages what is behind the glass, so the worst case is the most
// hostile single colour that can scroll underneath. Composite the tint over each
// candidate backdrop (source-over alpha blending), then test text contrast.
import { hexToRgb, contrast } from '../01-palette-contrast/contrast.mjs';

export function composite(tintHex, alpha, backdropHex) {
  const t = hexToRgb(tintHex), b = hexToRgb(backdropHex);
  return t.map((c, i) => Math.round(c * alpha + b[i] * (1 - alpha)));
}
export function worstCase({ text, tint, alpha, backdrops }) {
  let worst = { ratio: Infinity };
  for (const bd of backdrops) {
    const ratio = contrast(hexToRgb(text), composite(tint, alpha, bd));
    if (ratio < worst.ratio) worst = { ratio, backdrop: bd };
  }
  return worst;
}
// Smallest tint opacity (to 0.01) that keeps text >= target over every backdrop.
export function minAlpha(opts, target = 4.5) {
  for (let a = 0; a <= 1.0001; a += 0.01) {
    const alpha = Math.round(a * 100) / 100;
    if (worstCase({ ...opts, alpha }).ratio >= target) return alpha;
  }
  return null;
}
