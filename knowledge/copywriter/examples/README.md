# Copywriter worked examples

Run on 2026-12-11 with Node 22.

| Example | What good looks like | Run | Result |
|---|---|---|---|
| `01-copy-lint/` | `landing.js` is a real copy module in the shape of `src/lib/copy/`: sentence case, verbs on buttons, an honest "the funder decides" line, a scam tip pointing to grants.gov, SAMPLE on all demo strings, and errors with a next step. `lint-copy.mjs` checks every string, including template functions | `node --test`; `node lint-copy.mjs landing.js` | 4/4 pass; `PASS (0 warning(s))` |
| `02-error-rewrites/` | Five first-draft errors and the version that ships, each with the reason. The test proves that every draft fails the lint and every rewrite is fully clean, with no failures or warnings | `node --test` | 5/5 pass |

## What the lint enforces, and where each rule comes from
| Rule | Level | Source |
|---|---|---|
| No funding promise ("guaranteed", "get funded", "you qualify", "pre-approved", "free money") | fail | PRD hard rules; FTC substantiation (`docs/03`) |
| No first, only, #1 or best claims | fail | PRD hard rules; FTC (`docs/03`) |
| No "click"; no "click here", "read more" or bare "learn more" links | fail | HIG Writing; W3C WAI link text (`docs/01`, `docs/02`) |
| No "oops" or "uh-oh"; no robotic "Invalid …"; no "we" in errors | fail | HIG Writing (`docs/01`) |
| Every error contains a next-step verb | fail | HIG: "be clear about what someone can do to fix it" |
| Demo strings contain SAMPLE; no payment words | fail | PRD hard rules |
| Sentences of 25 words or fewer | fail | W3C WAI: short, clear sentences |
| Passive voice; hidden verbs | warn | digital.gov plain language (`docs/02`) |

`node lint-copy.mjs bad-landing.js` exits 1 with 11 failures and 1 warning. The file breaks each rule on purpose.

## Found while writing this
The lint flagged two of the first rewrites in example 02:
- "Your answers are saved" was passive. It became "Your answers stay on this device".
- The stale-proposal message was flagged because "Ask" was missing from the next-step verb list. The list was widened, and the sentence was also made active.

"Only" on its own is allowed ("It only takes 3 minutes"). Only claim shapes such as "the only hub" fail.
