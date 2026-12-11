# content/

Owner: content-curator (Vera). Checked 2026-12-11.

## stats.json
Every statistic on the landing page. Each record has `id`, `value`, `claim`, `source_name`, `source_url`, `published_date`, `verified_date` (YYYY-MM-DD), `quote`, `notes` and `status`.

- `status: "live"`: has a source link and a verified date. Show both next to the stat.
- `status: "drop"`: do not render. The `drop_reason` says why.
- `not_stats` lists figures that look like stats but are SAMPLE or placeholders (the "27", section 12, Giver, partner logos). Keep their SAMPLE labels.
- `alias_ids` lists older ids that point to the same record.

## Where things stand
Four stats are `live`, each checked on 2026-12-11 against a saved copy of the source page, with the exact sentence in `quote`:
- about 1/6 (Brookings; secondary, citing a 2019 report, so copy must say "about" and not imply it is current)
- 3.1% (Brookings, 2023 Census data)
- ~4,700 (Brookings; the Miami-Fort Lauderdale-West Palm Beach metro, not Miami-Dade alone)
- 51,285 (Miami-Dade County; the page gives no data year, so show "data year not stated")

Two stay `drop` because they have no citable source: the $1,500-$5,000 grant-writer cost ("market rates") and the Fanm estimate of 25,000+. "Shrinking" (OpenGrants) is also dropped.

The frontend must handle a page with no live stats (hide the stats block or show only the plain "3 counties"). Do not hard-code values.

## Rules
Primary sources only, no social media. Never round up or mix years. Re-verify every 180 days. A stat about a group (for example Black women-owned firms) describes the group and never decides who is eligible.
