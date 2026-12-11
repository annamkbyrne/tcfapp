# 01 · Use case: The Fanm Collective

*Researched 2026-12-11. Source of truth for the product is the Master PRD (v3, Dec 10, 2026). Where the PRD's parts disagree, **Part VII wins** (the PRD says so itself).*

## In one paragraph

The Fanm Collective is a mobile-first, installable web app (PWA) and community for **Black women founders of for-profit small businesses in South Florida** (Miami-Dade, Broward, Palm Beach). It finds local funding (grants, loans, pitch competitions), has people verify each listing, matches listings to the member's business, and gives her a clear next step every Monday. It puts a circle of experienced founders ("Givers") around her. Tagline: *"Nobody handed you the map. We're handing it down."* Positioning: *"AI-powered, human-verified."* The rule is "built for", never "the first" or "the only".

## Who it serves (from the PRD)

| Segment | Who | What they want | Primary CTA |
|---|---|---|---|
| **Builder** (primary) | Black women founders, idea stage to about $250K a year in revenue. The avatar is "Nadi": a skincare founder in year 3 with about $85K in revenue, 41 bookmarked grant links and one $2,500 course that went nowhere | Clarity on what she qualifies for this week, a next step, a circle that shares | **Get my free matches →** |
| **Giver** | Established founders (3+ years or $250K+) | To give back and be seen | **Become a founding Giver →** |
| **Sponsor** | Banks, corporations, economic-development groups | A pipeline of founders who are ready to borrow, plus results reports | **See partner packages →** |

The avatar sits at Schwartz's **Problem Aware** stage. She feels the funding gap and the overload of information, but she doesn't know a hub like this exists. The copy must lead with her pain in her own words ("Forty-one tabs. Zero next steps.") before it mentions features.

## The product, as data ("the fields")

The PRD defines the product through its data model. These fields are what agents will build against, so they are listed in one place here. The base is nine tables from `SPEC.md` (not in this repo yet). The PRD adds the following:

| Table / field | Key columns | Rules |
|---|---|---|
| `waitlist` | id, name, email, county, source (`founding`, `newsletter`, `calculator`, `circle`, `giver`, `sponsor`, `roadmap`), payload jsonb, consent bool, created_at | Anonymous users can only insert, through RLS. Only admins can read. A security-definer function returns the count only |
| `scorecards` | id, email, answers jsonb, score, stage, `recommended_plan` (`free`/`member`/`circle`), `top_fixes` jsonb, created_at (plus name, county) | Anonymous users can only insert. It feeds onboarding, so she never answers twice |
| `profiles` + | `entity_type` (`for_profit_llc`, `sole_prop`, `corporation`, `nonprofit`), `ai_questions_used`, `ai_period_start` | Free members get 3 funding-assistant questions a month |
| `resources` + | `entity_types[]`, `verified` bool, `verified_by`, `published_at`, last-verified date, county, eligibility, deadline | Listings expire automatically after the deadline or after 60 days without verification. Free members see a listing 7 days later unless it closes within 30 days |
| `saved_resources.status` | `saved → applying → submitted → funded → declined` | Shortlist pipeline. It produces real outcome data |
| `sponsored_seats` | id, sponsor_name, sponsor_type (giver/company/chamber/library), seats, assigned_profile_ids[], period | |
| `business_listings` | id, profile_id, name, logo_url, description, website, county, status (`pending`/`live`/`hidden`), reviewed_by | Moderated. Two valid reports hide a listing |
| `match_pledges` | id, profile_id, sponsor_id, raised_amount, match_cap, status | **Fanm never holds the money** |
| Live opportunity count | security-definer function over open, verified, unexpired `resources` (optionally by county) | Shown in the hero. Demo-critical |

### Funding-Ready Scorecard (`/scorecard`), exact rules

- 8 questions, each worth 0–3 points (24 possible). **Score = round(points ÷ 24 × 100).**
- Stages: 0–24 **I. Idea** · 25–49 **II. Launch** · 50–74 **III. Loan-ready** · 75–89 **IV. Funded** · 90–100 **V. Scale**. Each stage has a fixed headline and a recommended plan.
- **Three things to fix first** = the three lowest-scoring questions, skipping questions already at full points. **Ties are broken in the order 2, 3, 1, 4, 6, 7, 8, 5** (easiest fix first).
- The Writer agent may rephrase the fix lines but must **never change the scoring**. This makes the scorer a pure function and the first thing to unit-test (see [05-testing-and-accessibility.md](05-testing-and-accessibility.md)).
- The demo shows "Demo: no email is actually sent".

### AI in the product

- **Build agents (Claude Code):** Product Lead, Architect, Designer, Builder, Content Curator, Writer, QA. These become `.claude/agents/*.md` and appear in the Agent Console ([04](04-agent-console.md)).
- **In-app agents:** Matcher (business type, county, stage, revenue, goal), Writer (Learn drafts, the owner approves them), Curator (listings, deadlines, auto-expiry), funding assistant (explains package gaps in plain English, metered), Scorecard email.
- The FAQ must say the AI "can make mistakes and doesn't replace a lawyer, accountant or financial advisor".

### Hard rules every agent must follow

1. **No fake proof.** Every invented person, number, quote or logo carries a visible `SAMPLE` / illustrative / fictional label (`<SampleLabel>`, driven by `VITE_DEMO_MODE`).
2. **No guaranteed funding.** Write "get funding-ready", never "get funded" as a promise.
3. **No "first" or "only".**
4. **The audience is not the eligibility.** Copy speaks to Black women founders. No money is awarded by race; eligibility for money is business-based (county, revenue, stage). Counsel review is pending.
5. **No payments in the demo.** Paid CTAs open a "Reserve your spot" form.
6. Never use a third-party logo without written permission. Nothing from Solopreneur Studio or SMAKK may appear.

## External evidence for the problem (verified 2026-12-11)

| Claim | Figure | Source |
|---|---|---|
| Venture capital rarely reaches Black founders | Only ~$942M, **0.32% of total U.S. venture funding**, went to startups with a Black founder or co-founder in 2025. Even in the peak year the share was 1.5% | Crunchbase News, "Venture Dollars For Black Startup Founders Stay Scarce Despite AI Funding Boom" (2026): https://news.crunchbase.com/diversity/black-startup-founder-venture-funding-data-q1-2026/ |
| Black women specifically | "Black female startup founders have received just **0.34 percent** of the total venture capital spent in the U.S. so far this year" *(the year is not shown in the excerpt we read, so check the date before citing it)* | Crunchbase News: https://news.crunchbase.com/diversity/something-ventured-black-women-founders/ |
| Small-business credit is hard to get, even overall | In the 2023 Small Business Credit Survey (6,131 employer firms), only **51% of applicants were fully approved** for the financing they sought. Small banks and credit unions approved at least part of the request most often (75–76%) | Federal Reserve Banks, "Key insights from the 2023 Small Business Credit Survey" (Mar 7, 2024): https://fedcommunities.org/key-insights-2023-small-business-credit-survey/ |
| Credit gaps by owner race | The SBCS publishes race breakdowns in its *Firms in Focus* reports. **We did not verify a specific figure.** Pull the number directly from https://www.fedsmallbusiness.org/reports/survey/2022/2022-firms-in-focus (or the newest edition) before using it | Federal Reserve Banks |
| "Never pay to apply" | "Don't pay for a list of government grants — and don't pay any up-front fees… No government agency will ever contact you to demand that you pay to get a grant." The free federal list is grants.gov | FTC Consumer Advice, "Government Grant Scams": https://consumer.ftc.gov/articles/government-grant-scams |
| Fanm's stale-listing problem is real | The PRD's own competitor review notes a competitor homepage showing campaigns that ended ~1,000 days earlier | PRD Part V (internal observation, Dec 10, 2026) |

**Statistics in the PRD that still need a citation in the repo:** the "1/6, $1.5–5K, 3.1% (sourced)" stats in the *Sound familiar?* section and the "$1,500–$5,000 per proposal" grant-writer range. The PRD says they are sourced but doesn't include the links. The **Content Curator** agent should attach a URL and a verified date to each before launch (the PRD's own testing checklist requires this). We could not verify the grant-writer fee range or the Grant Professionals Association's no-commission rule from an official page in this session. The no-commission principle is widely stated, but cite GPA's Code of Ethics directly.

## What this means for the build

- **The phone comes first, and installing matters.** She reads between jobs and at 1 a.m. The PWA must install on iPhone and Android and work offline for saved resources, the current issue and the Path checklist ([02](02-pwa-installability.md)).
- **Trust features are the product.** Verified marks, last-verified dates, auto-expiry, scam checklists and SAMPLE labels are requirements, not polish.
- **The Scorecard is the demo's hero flow.** Landing → Scorecard → results → "Get my free matches" → onboarding must run without errors on a phone over venue Wi-Fi (PRD success criterion: loads in under 3 s).
- **Agents edit content, not rules.** All copy lives in `/src/lib/copy/landing.js` so the Writer agent can change the voice without touching layout code. The Agent Console's path allow-list should follow this split ([04](04-agent-console.md)).
