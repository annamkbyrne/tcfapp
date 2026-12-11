// WCAG 2.x relative luminance and contrast ratio.
// https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
export function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`bad hex ${hex}`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export function luminance(rgb) {
  const [r, g, b] = (typeof rgb === 'string' ? hexToRgb(rgb) : rgb).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
// large = WCAG large text (>=24px regular or >=18.66px bold)
export const passesAA = (fg, bg, { large = false } = {}) => contrast(fg, bg) >= (large ? 3 : 4.5);

export const FANM = {
  paper: '#F4EEE4', ink: '#161412', terracotta: '#B5552F', forest: '#1E3A2B',
  bone: '#E8DFD0', blush: '#E9C6B1', oxblood: '#7A2E2A', cocoa: '#4A2C22',
  taupe: '#5E574F', tonalGreen: '#2D5641', ochre: '#C8913A', white: '#FFFFFF',
};
