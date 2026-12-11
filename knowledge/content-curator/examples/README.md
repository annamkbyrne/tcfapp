# Content-curator worked examples

Run on 2026-12-11 with Node 22. The sources were fetched the same day. They are listed in `../docs/`.

| Example | What good looks like | Run | Result |
|---|---|---|---|
| `01-resource-screen/` | `screen.mjs` gives every resource a verdict of `accept`, `review` or `reject`, with a reason for each signal. The signals are the FTC grant-scam signs (fees, gift cards or wire, "you qualify", SSN to check eligibility, fake agencies, unsolicited contact), "government" on a non-.gov site, the SBA's "no grants to start or expand", a non-link source, a stale or future verified date, a passed deadline, and race-based eligibility (held for review, and never used to filter members) | `node --test` | 5/5 pass |
| `02-stat-record/` | `stat.json` is a real, verified record: the 2025 SBCS "54% … lean on their owners' personal funds" figure, with the report URL, DOI, publication date, population, the quote and a verified date. `check-stat.mjs` checks that the number matches the quote, that the link is the report page and not a home page, that the survey year is not after publication, the 180-day freshness window, and banned claim words | `node --test`; `node check-stat.mjs` | 5/5 pass; `PASS sbcs-2025-personal-funds` |

## What the screen printed for the three sample resources
- `sba-microloan`: **accept**, with no reasons.
- `fake-federal-grant`: **reject**, with 8 reject reasons and 1 review reason. Every FTC signal fired.
- `sample-pitch-competition`: **review**. Its eligibility mentions race, and it was last verified 285 days ago.

The pitch-night record is SAMPLE data, labelled in its name and description as the PRD requires. "Review" means a person decides; the screen never silently drops a resource.
