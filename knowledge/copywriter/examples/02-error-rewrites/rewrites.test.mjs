import test from 'node:test';
import assert from 'node:assert/strict';
import { lintCopy } from '../01-copy-lint/lint-copy.mjs';
import { rewrites } from './rewrites.js';

for (const r of rewrites) {
  test(`${r.where}: the draft fails and the rewrite passes`, () => {
    const before = lintCopy({ errors: { x: r.before } }).filter((x) => x.level === 'fail');
    const after = lintCopy({ errors: { x: r.after } });
    assert.ok(before.length > 0, `draft should fail: ${r.before}`);
    assert.deepEqual(after, [], `rewrite should be clean: ${r.after}`);
  });
}
