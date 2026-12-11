# agent-console-engineer: worked examples

Each example is plain Node 22 ES modules tested with `node:test`. No npm install is needed, and no network calls or real keys are used: Claude and GitHub are faked at the `fetch` boundary.

| Example | Shows | Run | Result (2026-12-11) |
|---|---|---|---|
| `01-sse-parser/` | Parsing a Claude SSE stream: frames split across chunks, `ping`, `text_delta`, `input_json_delta` parsed at `content_block_stop`, and `error` events | `cd 01-sse-parser && node --test` | 3/3 pass |
| `02-tool-loop/` | The tool_use → tool_result loop from the docs: assistant content passed back unchanged, one result per call, `is_error` for denied paths, a turn cap, and `propose_change` that only stores a proposal | `cd 02-tool-loop && node --test` | 4/4 pass |
| `03-atomic-commit/` | Approve → one commit for many files via ref → commit → tree(`base_tree`) → commit → ref(`force:false`); stale-proposal and race handling, against an in-memory fake that enforces GitHub's fast-forward rule | `cd 03-atomic-commit && node --test` | 5/5 pass |

A live, read-only check of the ref response shape also ran on 2026-12-11: `gh api repos/annamkbyrne/tcfapp/git/ref/heads/main` returned `{"ref":"refs/heads/main","object":{"type":"commit","sha":<40 hex>}}`, which matches the docs and the fake.
