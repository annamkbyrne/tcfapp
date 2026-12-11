import test from 'node:test';
import assert from 'node:assert/strict';
import { contrast, passesAA, FANM as C } from './contrast.mjs';

test('formula matches known WCAG values', () => {
  assert.equal(contrast('#000000', '#FFFFFF').toFixed(2), '21.00');
  assert.equal(contrast('#777777', '#FFFFFF').toFixed(2), '4.48'); // classic just-fails grey
});

// Pairs the design system approves for normal (<24px) text.
const approved = [
  ['ink', 'paper'], ['ink', 'bone'], ['taupe', 'paper'], ['taupe', 'bone'],
  ['white', 'terracotta'], ['paper', 'ink'], ['paper', 'cocoa'], ['paper', 'forest'],
  ['oxblood', 'paper'], ['cocoa', 'blush'],
];
for (const [fg, bg] of approved) {
  test(`${fg} on ${bg} passes 4.5:1`, () => {
    const r = contrast(C[fg], C[bg]);
    assert.ok(passesAA(C[fg], C[bg]), `${fg}/${bg} = ${r.toFixed(2)}`);
  });
}

// Pairs the design system bans. Each must actually fail, proving the rule is real.
const banned = [
  ['paper', 'terracotta'],   // cream on Terracotta
  ['ochre', 'forest'],       // Ochre text on Forest
  ['forest', 'blush', true], // Forest *headings* on Blush: banned even though it passes large; see README
];
for (const [fg, bg, policyOnly] of banned) {
  test(`${fg} on ${bg} is banned`, () => {
    const r = contrast(C[fg], C[bg]);
    if (!policyOnly) assert.ok(!passesAA(C[fg], C[bg]), `${fg}/${bg} = ${r.toFixed(2)} should fail`);
    console.log(`  ${fg}/${bg} = ${r.toFixed(2)}:1`);
  });
}
