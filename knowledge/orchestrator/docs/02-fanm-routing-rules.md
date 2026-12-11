# Fanm routing rules (from CLAUDE.md and docs/expert-roster.md)

Sources: repo `CLAUDE.md`, `docs/expert-roster.md`; mechanics from https://code.claude.com/docs/en/sub-agents.

1. Split the goal into tasks with **one owner and disjoint files** each.
2. Launch **every task with no unmet dependency in the same message** (one Agent call per expert). Never two experts on the same file at once.
3. Each brief contains: goal, acceptance criteria, files the expert owns for this task, inputs (paste the relevant parts of earlier Handoffs; the expert can't see them), constraints (PRD hard rules, architecture decision, no secrets), and "end with the Handoff block".
4. Read each Handoff. Route every `Next:` line; resolve conflicts between experts yourself or ask the user.
5. Gates: `security-engineer` signs off anything touching auth, secrets, tokens, the Console, headers, data or AI. `qa-engineer` gates every release. A new third-party API needs `software-architect` + `security-engineer`.
6. Protected paths (`.claude/**`, `netlify/**`, `netlify.toml`, `scripts/**`, `.github/**`, `public/sw.js`) change only through normal commits or PRs, never the Agent Console.
7. Pushing to `main` and approving Console proposals need the **user's explicit go-ahead**.
8. To continue an expert's earlier work, resume it with `SendMessage` instead of starting a new one (it keeps its history).
