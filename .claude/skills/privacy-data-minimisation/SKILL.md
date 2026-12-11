---
name: privacy-data-minimisation
description: "Collecting and keeping only the data Fanm needs: minimal fields, consent copy, hashing, retention and deletion. Use when adding a form, store or log."
user-invocable: false
metadata:
  roster-skill: "Privacy and data minimisation"
  lead: security-engineer
  shared-by: "software-architect, product-lead, copywriter"
---
# Privacy and data minimisation

- Collect only what a feature needs: waitlist (name, email, county), Scorecard (answers, score, email if she asks for results), Reserve form (name, email, tier). No race, date of birth or financial account data.
- Say why at the point of collection, in plain words, with a link to the privacy page.
- Hash IPs; don't log emails or form contents; logs keep request IDs and status only.
- Retention: delete expired sessions, jobs and unused proposals with a scheduled function; keep waitlist data until she unsubscribes or asks for deletion.
- Deletion on request: one documented procedure that removes every Blobs key for an email.
- Member data never goes to the Agent Console or into Claude prompts beyond the single request that needs it.
