# Founder decisions

Decisions the founder made directly. Newest first. Agents read this before changing anything it covers.

## 2026-12-11 (after the v1 build)

| Topic | Decision | What it means for the team |
|---|---|---|
| Role of the PRD | The PRD, the V3 landing page and its stylesheet are **guides and inspiration, not the source of truth**. The agents are the experts: they research, and they build what makes sense for the founders Fanm serves. | Experts may depart from the PRD when their research supports it. They record the reason and the source. The PRD hard rules below still apply, because they are legal and ethical guardrails rather than product choices. |
| Hero headline | "Everything you need to get funded" stays. | Shipped. The FAQ and the "never covers whether a funder says yes" line make clear that funding isn't guaranteed. |
| Scorecard email | The demo does not save names or emails. This can change later. | To add it later: a new field in the Function and the stored record, consent and privacy copy, a retention and deletion path, and a security-engineer sign-off. |
| Access control | The founder plans to restrict access later, possibly with Supabase. | Not built now. Supabase is outside the current architecture (Netlify Functions and Blobs only). When the time comes, software-architect and security-engineer evaluate it against Netlify-native options before anything is added. The bundle secret scan currently fails the build on any `VITE_*KEY` variable, by design. |
| Founding Member cap | The 100-member cap is real. | The copy can state it as fact. |
| Changing plans | Members can change plans. | The FAQ answer stands. |
| 90-day plan | Comes at no extra cost, as the PRD says. | The PRD's approved wording is in the copy: if her package isn't complete in 90 days, Fanm keeps working with her at no extra cost, as long as she has finished her checklist steps. |
| Publishing results | The founder plans to publish results. | The copy says "We'll publish…". |
| Founder's Letter | Approved for the website as it is. | No further sign-off is needed. |
| FAQ: "Is Fanm only for Black women?" | Leave as it is for the class demo. | Get a legal review before a public launch. |

## 2026-12-12: accepted risks (v1.1)

The founder accepted both Low residual risks from the v1.1 security review (`docs/security/v1-threat-model.md` §7):

| Risk | What it means | Mitigation kept |
|---|---|---|
| Stage and county in Netlify request logs | The `/resources?stage=&county=` link puts a founder's stage and county in Netlify's request logs. | Values come only from fixed lists; nothing identifies her; no name, email or free text is ever in a URL. |
| A well-formed but false program record | A program can pass every automated check and still be wrong if the official site changes. | Each live record has a verbatim source quote, a verified date and a re-check date 60 days out; a record past it shows the stale notice. |

## PRD hard rules (still in force)

These are kept because they protect founders and Fanm, not because the PRD says so:

- SAMPLE labels on demo data
- never promise funding
- no "first" or "only" claims
- eligibility is never based on race
- no real payments in the demo
- every statistic has a source and a verified date
