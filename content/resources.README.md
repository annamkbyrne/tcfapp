# content/resources.json

Owner: content-curator (Vera). Built 2026-12-11.

A list of funding and readiness resources for founders of for-profit businesses in Miami-Dade, Broward and Palm Beach. The app renders only records with `status: "live"`.

## Schema

| Field | Meaning |
|---|---|
| `id` | Stable kebab-case id |
| `name`, `org` | What it is called and who runs it |
| `type` | `grant`, `loan`, `microloan`, `advising`, `accelerator` or `program` |
| `counties` | `miami-dade`, `broward`, `palm-beach`, or `statewide` / `national` if it truly serves the area |
| `stages` | `idea`, `launch`, `loan-ready`, `funded`, `scale` (the ids in `src/lib/scorecard`). Tagged from what the page says, e.g. an "operating business" rule excludes `idea` |
| `fixes` | Scorecard question ids `"1"` to `"8"` the resource helps close (see `fixes_key` in the JSON). Funding sources have `[]`. Only page-supported fixes are tagged |
| `amount` | Text from the provider, or `null`. Never rounded or guessed |
| `cost` | `"free"`, or the fee or interest, or a note to ask the lender |
| `eligibility` | Plain words, in the provider's own terms |
| `url` | Official https page (primary source only, never social media) |
| `source_quote` | Short verbatim quote from that page, or `null` if the page was not read |
| `verified` | Date (YYYY-MM-DD) someone opened the official page and checked it. `null` if not |
| `fee_screen`, `fee_screened` | The scam screen result in words, and the date. Live records: no application fee stated, no guarantee, official site. Dropped records not read say "not screened" with a `null` date |
| `reverify_by` | 60 days after `verified` (2027-02-09 for today's live records); `null` on dropped records. Past it, the record is stale |
| `verifier` | Who checked it |
| `verification` | `main-session-fetch` (official page fetched and quoted), `page-read` (opened and quoted by Vera), `knowledge-note` (from a saved official-page note in `knowledge/`; re-check), or `search-extract` (only a search summary; not enough to go live) |
| `status` | `live` (show) or `drop` (never show) |
| `drop_code`, `drop_reason` | Why it is dropped: `pending-fetch`, `closed`, `race`, `fee`, `unconfirmed` |
| `notes` | Caveats, related links, what to check next |

`race_screen_keywords` (top of the JSON) is the list for the AC-RES-6.6 test: no live record's `name` or `eligibility` may match a keyword as a whole word or phrase. Women-focused wording is allowed. A match is a flag for a person to read.

`leads_not_added` lists ideas that have no record yet.

## How an entry goes live

1. Open the official page (not a news story, blog or aggregator).
2. Copy one short sentence exactly into `source_quote`.
3. Check the amount, deadline, eligibility and cost against the page.
4. Screen it (`knowledge/content-curator/examples/01-resource-screen/screen.mjs`): no up-front fee, no guaranteed approval, no SSN or bank details to "qualify", no fake agency, official site.
5. Set `verified` to today, `verifier`, `verification: "page-read"`, `status: "live"`, and clear the drop fields.

## What never goes live

- Race-based eligibility. A program limited by the owner's race or ethnicity stays `drop` with `drop_code: "race"`. Fanm never gates a member, a score or a match on race. Unclear cases go to product-lead.
- Any fee to apply, or any guarantee of approval or funding.
- A page that could not be opened. No invented data: if it was not read, it is `drop`.
- "SBA grants to start a business". SBA does not provide them. Say "may qualify" and "the lender decides" for loans.

## Refresh rule

- Re-verify every live entry every 60 days. Open the page again and update `verified`.
- Drop on a missed deadline: if a deadline passes, or a link or page no longer matches, set `status: "drop"` with `drop_code: "closed"` or `unconfirmed`. Keep the record so nobody re-adds it unreviewed.
- Any `verified` date older than 60 days is stale: do not show it as current until it is re-checked.
- Rolling programs (SBDC, SCORE) still need the 60-day check, because requests can pause.

## State on 2026-12-11

The sandbox could not open official hosts, so the main session fetched pages. 14 records are live (the two statewide and national SCORE and Florida SBDC Network records are the "Somewhere else in Florida" fallbacks for idea-stage founders). Of the earlier 12: 10 from `main-session-fetch` and 2 SBA loan records (7(a), 504) from the notes in `knowledge/content-curator/docs/02-sba-grants-and-loans.md` (re-check). 13 are dropped: 6 `pending-fetch` (not yet opened), 3 `closed`, 3 `race`, 1 `fee`.
