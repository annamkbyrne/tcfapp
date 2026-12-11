# Backlog slice: Scorecard for the demo (product-lead)

Goal: a visitor can take the Scorecard on a phone at the demo and see honest results in under 3 minutes.
Source of truth: PRD Part VII #13. Acceptance: `../01-scorecard-feature/scorecard.feature`.

| # | Story | Owner | Priority | Acceptance | Hard-rule check |
|---|---|---|---|---|---|
| 1 | As a founder, I answer 8 questions one at a time | frontend-builder (flow by ux-designer-apple-hig) | Must | Rule 1 outline rows; keyboard-only completion | No timers; "Prefer not to say" offered on Q8 |
| 2 | As a founder, I see score, stage and headline | frontend-builder | Must | Outline rows (0→I … 100→V) | No "you will be funded"; one CTA "Get my free matches" |
| 3 | As a founder, I see my 3 things to fix | frontend-builder | Must | Tie order 2,3,1,4,6,7,8,5 scenario | Fix lines from copy file only |
| 4 | As a founder, I can give name, email, county to get results by email | netlify-engineer + api-integration-engineer | Should | Email stored hashed in key; consent line shown | Eligibility never asked by race; minimal fields |
| 5 | As the team, demo data is labelled | content-curator + copywriter | Must | Every sample item shows SAMPLE | SAMPLE labels |
| 6 | As a judge, I can install it on my phone | pwa-engineer | Could | Install prompt test passes on Android; iOS sheet copy | none |

Out of scope for the demo: real email sending (story 4 stores only), payments (PRD: no real payments in the demo), Writer rephrasing.

Definition of done (every story): `.feature` scenarios pass in Playwright, axe clean in both themes, `security-engineer` sign-off for story 4, `qa-engineer` gate.

Order: 1 → 2 → 3 (one dependency chain, one owner), with 4, 5 and 6 in parallel from day one.
