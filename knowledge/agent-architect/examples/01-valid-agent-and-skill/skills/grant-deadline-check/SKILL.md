---
name: grant-deadline-check
description: "Rules for flagging closed and stale Fanm funding resources by deadline and verified date. Use when checking or refreshing resources."
user-invocable: false
metadata:
  lead: deadline-checker
  shared-by: "content-curator"
---
# Grant deadline check

- Dates are ISO 8601 (`YYYY-MM-DD`) in UTC.
- **closed**: `deadline` is before today. Hide it from members and keep it in the archive.
- **closing soon**: within 7 days. Show it in Amber, with text as well as colour.
- **stale**: `verified_on` is more than 30 days old. Send it to content-curator to re-verify. Never show "Last verified" for a stale date without this flag.
- A missing deadline is "rolling or unknown", never a guess.
