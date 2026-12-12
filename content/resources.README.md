# content/resources.json and content/resources-review.json

Owner: content-curator (Vera). Built 2026-12-11.

Funding and readiness resources for founders of for-profit businesses in Miami-Dade, Broward and Palm Beach, plus statewide and national fallbacks.

## Two files

| File | What it holds | Ships in the app? |
|---|---|---|
| `content/resources.json` | Only live records (14), plus the top-level rules: `rule`, `fixes_key`, `race_screen_keywords`, `race_screen_note`, `reverify_rule`, `fee_screen_rule`, `fee_screen_result_rule` | Yes. The adapter imports only this file |
| `content/resources-review.json` | The 13 dropped records (pending-fetch, closed, race, fee) in the same shape, plus `leads_not_added`, with its own `version` and `checked_date` | No. Internal review only. Never import it from `src/` |

Why two: the whole of `resources.json` goes into the app bundle. Drop reasons, race-restricted programs, search-extract notes and leads are internal and must not ship.

Live `notes` hold provider facts only. Process remarks (my readings, things to confirm) are kept in `moved_process_notes` in `resources-review.json`. Stats follow the same split: `content/stats.json` (live stats and the 3-counties scope record) ships; `content/stats-review.json` (dropped stats, `not_stats` rulings, process notes) never does.

The app renders a record only if `status` is `"live"` and `fee_screen_result` is `"pass"`.

## Schema (same in both files)

| Field | Meaning |
|---|---|
| `id` | Stable kebab-case id |
| `name`, `org` | What it is called and who runs it |
| `type` | `grant`, `loan`, `microloan`, `advising`, `accelerator` or `program` |
| `counties` | `miami-dade`, `broward`, `palm-beach`, or `statewide` / `national` if it truly serves the area |
| `stages` | `idea`, `launch`, `loan-ready`, `funded`, `scale` (the ids in `src/lib/scorecard`). Tagged from what the page says, e.g. an "operating business" rule excludes `idea` |
| `fixes` | Scorecard question ids `"1"` to `"8"` the resource helps close (see `fixes_key`). Funding sources have `[]`. Only page-supported fixes are tagged |
| `amount` | Text from the provider, or `null`. Never rounded or guessed |
| `cost` | `"free"`, or the fee or interest, or a note to ask the lender |
| `eligibility` | Plain words, in the provider's own terms |
| `url` | Official https page (primary source only, never social media) |
| `source_quote` | Short verbatim quote from that page, or `null` if the page was not read |
| `verified` | Date (YYYY-MM-DD) someone opened the official page and checked it. `null` if not |
| `fee_screen` | The scam screen in words (no application fee, no guarantee, official site) |
| `fee_screen_result` | Structured outcome: `pass`, `fail` or `not-screened`. Only `pass` may render. All records in `resources.json` are `pass` |
| `fee_screened` | Date of the screen, or `null` if not screened |
| `reverify_by` | 60 days after `verified` (2027-02-09 for today's live records); `null` on dropped records. Past it, the record is stale |
| `verifier` | Who checked it |
| `verification` | `main-session-fetch` (official page fetched and quoted), `page-read`, `knowledge-note` (from a saved note; re-check), or `search-extract` (only a search summary; never live) |
| `status` | `live` (show) or `drop` (never show) |
| `drop_code`, `drop_reason` | Why it is dropped: `pending-fetch`, `closed`, `race`, `fee`, `unconfirmed` |
| `notes` | Caveats, related links, what to check next |

`race_screen_keywords` is the list for the AC-RES-6.6 test: no live record's `name` or `eligibility` may match a keyword as a whole word or phrase. Women-focused wording is allowed. A match is a flag for a person to read.

## How an entry goes live

1. Open the official page (not a news story, blog or aggregator).
2. Copy one short sentence exactly into `source_quote`.
3. Check the amount, deadline, eligibility and cost against the page.
4. Screen it (`knowledge/content-curator/examples/01-resource-screen/screen.mjs`): no up-front fee, no guaranteed approval, no SSN or bank details to "qualify", no fake agency, official site.
5. Set `verified` to today, `verifier`, `verification`, `fee_screen`, `fee_screen_result: "pass"`, `fee_screened`, `reverify_by` (60 days on), `status: "live"`, and clear the drop fields.
6. Move the record from `resources-review.json` to `resources.json`.

## What never goes live

- Race-based eligibility. A program limited by the owner's race or ethnicity stays in the review file with `drop_code: "race"`. Fanm never gates a member, a score or a match on race. Unclear cases go to product-lead.
- Any fee to apply, or any guarantee of approval or funding.
- A page that could not be opened. No invented data.
- "SBA grants to start a business". SBA does not provide them. Say "may qualify" and "the lender decides" for loans.

## Refresh rule

- Re-verify every live entry every 60 days (`reverify_by`). Open the page again and update `verified`, `fee_screened` and `reverify_by`.
- Drop on a missed deadline: if a deadline passes, or a link or page no longer matches, set `status: "drop"` with `drop_code: "closed"` or `unconfirmed` and move the record to `resources-review.json`. Keep it there so nobody re-adds it unreviewed.
- A record past `reverify_by` is stale: do not show it as current until it is re-checked.
- Rolling programs (SBDC, SCORE) still need the 60-day check, because requests can pause.

## State on 2026-12-11

14 live records in `resources.json`. 13 dropped in `resources-review.json`: 6 `pending-fetch`, 3 `closed` (including Miami-Dade Mom and Pop, which product-lead ruled is not shown until a district posts a deadline), 3 `race`, 1 `fee`.
