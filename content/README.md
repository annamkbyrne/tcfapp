# content/

Owner: content-curator (Vera). Checked 2026-12-11.

## stats.json
Every statistic on the landing page. Each record has `id`, `value`, `claim`, `source_name`, `source_url`, `published_date`, `verified_date` (YYYY-MM-DD), `quote`, `notes` and `status`.

- `status: "live"`: has a source link and a verified date. Show both next to the stat.
- `status: "drop"`: do not render. The `drop_reason` says why.
- `not_stats` lists figures that look like stats but are SAMPLE or placeholders (the "27", section 12, Giver, partner logos). Keep their SAMPLE labels.
- `alias_ids` lists older ids that point to the same record.

## Where things stand
Right now every sourced stat is `drop`. In this session www.brookings.edu and www.miamidade.gov could not be opened, so I could not copy exact lines. Search summaries agree on 1/6, 3.1%, ~4,700 and 51,285, and the likely source pages are in `source_url`. To release them, open each page, copy the sentence and data year into `quote`, set `verified_date`, and change `status` to `live`.
Two stats have no citable source and stay dropped until one is found: the $1,500-$5,000 grant-writer cost ("market rates") and the Fanm estimate of 25,000+.

The frontend must handle a page with no live stats (hide the stats block or show only the plain "3 counties"). Do not hard-code values.

## Rules
Primary sources only, no social media. Never round up or mix years. Re-verify every 180 days. A stat about a group (for example Black women-owned firms) describes the group and never decides who is eligible.
