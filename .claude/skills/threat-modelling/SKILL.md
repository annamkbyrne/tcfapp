---
name: threat-modelling
description: "Threat-modelling Fanm features and the Agent Console: assets, attackers, abuse cases, mitigations. Use before building anything that touches auth, data, money, AI or commits."
user-invocable: false
metadata:
  roster-skill: "Threat modelling"
  lead: security-engineer
  shared-by: "software-architect, agent-console-engineer"
---
# Threat modelling

For each feature, write a short entry in `docs/security/threat-model.md`:
1. **Assets:** API keys, the GitHub token, the Console session, member data (emails, scorecards), the `main` branch, the Claude budget.
2. **Entry points:** every `/api/*` function, form fields, repo files read by agents, pasted chat content.
3. **Attackers:** anonymous internet users and bots, a person with a stolen session, prompt-injected content, a compromised dependency.
4. **Abuse cases** (STRIDE as a prompt): spoofed Origin, brute-force login, injection that makes an agent propose `.github/` or `netlify.toml` edits, cost exhaustion, scraping of member data, XSS through model output.
5. **Mitigations** mapped to each case, and the **test** that proves it (see `security-testing`).
6. **Residual risk** and who accepted it.

Re-review when a feature adds a new entry point, store, token permission or third-party API.
