I built the Scorecard function.

## Handoff
Summary: Added POST /api/scorecard that scores answers server-side and stores the result in the scorecards Blobs store.
Files changed: netlify/functions/scorecard.mjs, netlify/lib/scoring.mjs
Decisions: Email stored as SHA-256 hash only (privacy-data-minimisation). Rate limit 10/min per IP.
Checks: node --test netlify/lib (12 pass); e2e not run
Open questions: Should results email go out from the demo? Needs the user.
Next: frontend-builder - call /api/scorecard from the results step
Next: netlify-engineer - add the rate-limit config and confirm the 6 MB payload limit is irrelevant
