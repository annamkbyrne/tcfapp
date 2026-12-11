import test from 'node:test';
import assert from 'node:assert/strict';
import { composite, worstCase, minAlpha } from './glass-contrast.mjs';

// Anything that can scroll under the Fanm tab bar: palette fills, photo extremes.
const BACKDROPS = ['#FFFFFF', '#000000', '#F4EEE4', '#161412', '#B5552F', '#C8913A', '#1E3A2B', '#E9C6B1'];

test('composite is plain alpha blending', () => {
  assert.deepEqual(composite('#FFFFFF', 0.5, '#000000'), [128, 128, 128]);
  assert.deepEqual(composite('#F4EEE4', 1, '#000000'), [244, 238, 228]);
});

test('light bar: Ink text on Paper glass needs a real tint, not a wash', () => {
  const opts = { text: '#161412', tint: '#F4EEE4', backdrops: BACKDROPS };
  const thin = worstCase({ ...opts, alpha: 0.3 });
  assert.ok(thin.ratio < 4.5, `30% wash should fail, got ${thin.ratio.toFixed(2)} over ${thin.backdrop}`);
  const a = minAlpha(opts);
  console.log(`  light bar min tint alpha = ${a}`);
  assert.ok(a !== null && a <= 0.72, 'the 72% token must be enough');
  assert.ok(worstCase({ ...opts, alpha: 0.72 }).ratio >= 4.5);
});

test('dark bar: Paper text on Ink glass', () => {
  const opts = { text: '#F4EEE4', tint: '#161412', backdrops: BACKDROPS };
  const a = minAlpha(opts);
  console.log(`  dark bar min tint alpha = ${a}`);
  assert.ok(a !== null && a <= 0.72);
});

test('35% black scrim (HIG clear glass) over a white photo still needs a tinted bar', () => {
  // White photo + 35% black scrim = #A6A6A6; white text on it fails.
  const scrimmed = composite('#000000', 0.35, '#FFFFFF');
  assert.deepEqual(scrimmed, [166, 166, 166]);
});
