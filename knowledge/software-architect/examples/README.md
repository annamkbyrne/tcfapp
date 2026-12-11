# Software-architect worked examples

Run on 2026-12-11 with Node 22 and Vite 7.3.8.

| Example | What good looks like | Run | Result |
|---|---|---|---|
| `01-spec-data-model/SPEC-excerpt-data-model.md` | Every Blobs store with its key shape, value, consistency mode, writer, conditional-write rule and retention. There is no PII in any key, and keys are versioned and date-prefixed | Reviewed against `docs/02-netlify-blobs.md` | n/a (a spec) |
| `02-blobs-keys/keys.mjs` | One module builds every key. It enforces the 600-byte key and 64-byte store-name limits, hashes emails, rejects path-like ids and adds a `v1/` prefix | `node --test` | 5/5 pass |
| `03-bundle-secret-scan/` | A real `vite build` of `demo/`, then `scan-dist.mjs` over `dist/` | see below | The good build passes and the bad build fails |

## Example 03, step by step
The demo app was built twice in a scratch folder.

1. **The right way.** `.env` held `VITE_DEMO_MODE=true` and `ANTHROPIC_API_KEY=sk-ant-FAKE…` (fake). Vite did **not** inline the unprefixed key: `import.meta.env.ANTHROPIC_API_KEY` became `undefined`. The scan printed `PASS: no secrets in bundle`.
2. **The mistake.** The key was renamed to `VITE_ANTHROPIC_API_KEY`. Vite inlined it into `dist/assets/index-*.js`, and the scan printed `FAIL … Anthropic key` and exited with code 1.

This is the Vite docs' warning made concrete. Any `VITE_` variable ships to every visitor, so the scan runs in CI after every build.
