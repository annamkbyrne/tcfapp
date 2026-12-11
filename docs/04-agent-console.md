# 04 · Agent Console: design, security and long-running jobs

*Researched 2026-12-11 from the Claude API docs (platform.claude.com), Netlify docs, GitHub REST docs and the OWASP Top 10 for LLM Applications 2025. Items marked **(verify)** come from general knowledge, not from a page read in this session.*

## What it is

A page in the deployed app (`/console`) where the project owner can:

1. **See every agent** defined in `.claude/agents/*.md`, with its **name, model and personality**.
2. **Chat with any agent.** The browser talks only to our Netlify Functions. **Only a Netlify Function calls the Claude API**, with the key in an environment variable.
3. **Let an agent propose code changes.** Nothing is committed until the owner reviews the diff and clicks **Approve**. Approve commits to GitHub `main`, and Netlify's continuous deployment then redeploys the site.

The console is for the owner and the build team, not for members. It is hidden from navigation, marked `noindex`, and gated by a password.

## Agent definitions (`.claude/agents/*.md`)

Claude Code subagents are Markdown files with YAML frontmatter; the body is the agent's system prompt (https://code.claude.com/docs/en/sub-agents, checked 2026-12-11). Only `name` and `description` are required. This project also uses `model` (`opus`, `sonnet`, `haiku`, `fable`, `inherit` or a full ID), `tools`, `disallowedTools`, `skills` and `color`. There is no standard "personality" field, so we add one; Claude Code ignores unknown fields without an error:

```markdown
---
name: writer
description: Writes and revises all Fanm copy in the brand voice. Use for headlines, FAQ, microcopy.
model: sonnet
personality: Warm, direct big sister who edits the magazine. Plain words, never hype.
tools: Read, Edit
---
You are the Writer for The Fanm Collective…
(Brand voice rules, hard rules from PRD, words to use/avoid, file ownership.)
```

The team is 15 files (see [expert-roster.md](expert-roster.md)); the PRD's seven build roles map onto them.

**How the Console reads them:** a build step (`scripts/build-agents-manifest.mjs`) parses the frontmatter and body into `netlify/lib/agents.generated.json`. The functions bundle includes that file. **Don't publish it as a static file**, because system prompts can contain internal guidance. `GET /api/agents` (password-gated) returns `{ name, description, personality, model, modelId }` for the list. The Console shows the **personality** line, falling back to the `description`.

**Mapping models to API IDs** (server-side table; current IDs from https://platform.claude.com/docs/en/about-claude/models/overview):

| Alias in agent file | Claude API model ID | Price per MTok in/out | Notes |
|---|---|---|---|
| `opus` | `claude-opus-5-5` | $4 / $20 | Anthropic's suggested default ("start with Claude Opus 5.5 for most workloads") |
| `sonnet` | `claude-sonnet-5-5` | $2 / $10 | Good default for the Writer, Designer and QA chat |
| `haiku` | `claude-haiku-5-5` | from $0.10 / from $0.50 | Cheap triage and summaries |
| `fable` | `claude-fable-5-2` | $8 / $40 | "Demanding reasoning and long-horizon agentic work". Reserve for the Architect if needed |
| `inherit` / missing | the console default (`claude-sonnet-5-5`) | | |

All four have a 1M-token context and 128K max output. Keep this table in server code (`netlify/lib/models.mjs`) and **reject any model ID that isn't in it**, so a crafted request can't pick an expensive or retired model.

## Claude API usage (what the function sends)

Facts from the Claude docs (Messages, Streaming, Tool use, Rate limits, Errors):

- `POST https://api.anthropic.com/v1/messages` with `model`, `max_tokens`, `messages` (required) and a top-level **`system`** (the agent's Markdown body + the PRD hard rules + the tool rules).
- Auth header `x-api-key` (or `Authorization: Bearer`), plus `anthropic-version` and `content-type: application/json`. **Use the official SDK** (`@anthropic-ai/sdk`), which sets these headers. Current doc examples show `anthropic-version: 2026-10-21`.
- The SDK refuses to run in browsers unless `dangerouslyAllowBrowser: true` is set, "to avoid exposing your secret API credentials". **Never set it.** The key lives only in a function.
- **Streaming** (`stream: true`, SSE): `message_start` → for each block `content_block_start` / `content_block_delta` (`text_delta`, `input_json_delta`, `thinking_delta`) / `content_block_stop` → `message_delta` (stop_reason, cumulative usage) → `message_stop`. There may be `ping` events and an `error` event (`overloaded_error` ≈ HTTP 529). "Handle unknown event types gracefully."
- **Tool use:** define tools with `name`, `description` and `input_schema` (JSON Schema). Claude answers with `stop_reason: "tool_use"` and `tool_use` blocks (`id`, `name`, `input`). We run the tool and reply with a `tool_result` block that carries the matching `tool_use_id`. Set **`strict: true`** on tools to guarantee the inputs match the schema.
- **Important:** on Opus 5.5, Sonnet 5.5 and Fable 5.x, `tool_choice` of `any` or `tool` returns **400**. Only `auto` and `none` work. Design prompts so the agent *chooses* `propose_change`. Don't try to force it.
- **Errors and retries:** 429 `rate_limit_error` (respect `retry-after`), 529 `overloaded_error`, 500 `api_error`. The SDK retries twice by default with backoff. A 429 caused by the monthly spend cap has **no** `retry-after` and keeps failing until access resumes. Show the user a clear message instead of retrying forever.
- **Prompt caching:** put a `cache_control` breakpoint after the system prompt and tool definitions, which stay the same across turns. Cached reads cost much less and don't count toward ITPM.

### Tools the Console gives agents (all run server-side)

| Tool | Purpose | Guardrails |
|---|---|---|
| `list_files(prefix)` | Browse the repo tree | Read allow-list. Never lists `.env*` or the deny-list |
| `read_file(path)` | Read one file from `main` (GitHub contents API, read-only) | Read allow-list. Max 200 KB. Content is wrapped and labeled as **untrusted data** |
| `propose_change({ title, summary, files: [{ path, action: "create"\|"update"\|"delete", content? }] })` | **Creates a proposal. It never commits** | `strict: true` schema. Write allow-list, file-count and size limits. Stored as `pending` |

There is no shell tool, no network tool, and no tool that can approve. **Approval exists only as a human button.**

## Request flow

```
Owner ──login──▶ /api/auth/login ── verify password hash ─▶ set session cookie (Blobs session)
Owner ──chat───▶ /api/agent-chat (streaming fn, ≤60 s)
                   ├─ auth + origin check + rate limit + budget check
                   ├─ load agent prompt (agents.generated.json) + history
                   ├─ Claude Messages API (stream) ── tool_use? ─▶ run read tools / store proposal
                   └─ pipe text deltas to browser (SSE); emit {proposalId} when created
Owner ──view───▶ /api/proposals/:id  → files + unified diff vs. main at proposal's baseSha
Owner ─APPROVE─▶ /api/proposals/:id/approve  (POST, re-auth'd session, CSRF/origin check)
                   ├─ conditional write: status pending→approving (onlyIfMatch ETag)
                   ├─ re-validate allow-list & limits (never trust the stored proposal blindly)
                   ├─ GitHub: ref → base tree → blobs → tree → commit → PATCH ref (no force)
                   ├─ status → committed {commitSha}; append audit log
                   └─ Netlify sees push to main → builds → publishes (≈ minutes)
```

### Committing to GitHub (REST, fine-grained token)

Sources: https://docs.github.com/en/rest/repos/contents, https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens, https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api

- **Single file:** `PUT /repos/{owner}/{repo}/contents/{path}` with `message`, Base64 `content`, `branch`, and **`sha` (required when updating)**, which is the blob SHA of the file being replaced. A stale `sha` returns `409 Conflict`, which gives optimistic locking for free. Don't call it and "Delete a file" **in parallel**: "the concurrent requests will conflict… use these endpoints serially."
- **Several files in one atomic commit (recommended):** use the Git Database API. `GET` the ref → `POST /git/blobs` (or inline content) → `POST /git/trees` with `base_tree` → `POST /git/commits` with `parents: [baseSha]` → `PATCH /git/refs/heads/main` with `force: false`. If `main` moved after the proposal was made, compare `baseSha` with the current head. Auto-rebase only if none of the proposal's files changed. Otherwise mark the proposal **stale** and ask the agent to regenerate it.
- Headers: `Authorization: Bearer <token>`, `Accept: application/vnd.github+json`, `X-GitHub-Api-Version: 2026-03-10` (the current version shown in the docs).
- **Rate limits:** 5,000 requests/hour for a PAT. Secondary limits include **at most 80 content-generating requests per minute and 500 per hour** and at most 100 concurrent requests. Mutating calls cost 5 points against a 900-points/minute per-endpoint budget. Approvals are rare, so this is fine, but cap proposals per hour anyway.
- Commit message: `"<title>\n\nProposed-by: <agent> (<modelId>)\nProposal: <id>\nApproved-in: Agent Console"`.

## Security design

### 1. A password gate (no Netlify paid feature needed)

Netlify's built-in password protection is the wrong tool here. It needs a Pro plan; on credit-based Free and Personal plans "Password protection isn't available". It also protects **the whole site**, while Fanm's landing page must stay public (https://docs.netlify.com/manage/security/secure-access-to-sites/password-protection/). So we build an app-level gate:

- **Store only a password hash** in the env var `CONSOLE_PASSWORD_HASH`, never the password. Use a slow, salted KDF: scrypt (built into `node:crypto`) or Argon2id. **(verify)** the parameters against the OWASP Password Storage Cheat Sheet (https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Compare with `crypto.timingSafeEqual`.
- **Sessions:** a random 32-byte session ID stored in a **strongly consistent** Blobs store (`sessions/<id>` → `{ createdAt, expiresAt, ipHash }`). The cookie is `__Host-console_session` with `HttpOnly; Secure; SameSite=Strict; Path=/`, a short idle timeout (e.g. 2 h) and a 12 h absolute timeout. Logout deletes the blob. Set it with `context.cookies.set`.
- **CSRF:** `SameSite=Strict` plus an `Origin` header check on every non-GET request (it must equal the site URL from `process.env.URL`).
- **Lockout:** count failed logins per IP in Blobs (`login-fails/<ipHash>`). After 5 failures, lock that IP for 15 minutes. Also use the platform rate limit below.
- **Accessibility of the gate (WCAG 2.2 SC 3.3.8):** allow paste and password managers (`autocomplete="current-password"`), and use no CAPTCHA puzzles.
- **Every `/api/*` console function checks the session first.** The console UI being hidden is not security.

### 2. A fine-grained token limited to this one repository

From GitHub's *Managing your personal access tokens*:

- **Resource owner:** `annamkbyrne`. **Repository access:** *Only select repositories* → **`annamkbyrne/tcfapp`** only.
- **Permissions:** Repository → **Contents: Read and write**. That covers the contents API and the Git Database blob, tree, commit and ref endpoints. **Metadata: Read** is required and added automatically **(verify in the UI)**. **Grant nothing else.** In particular, **don't grant Workflows**: creating or updating a workflow file needs "Contents (write) **and** Workflows (write)", so leaving Workflows out means GitHub itself refuses agent edits to `.github/workflows/`. Add **Pull requests: write** only if you later switch to PR-based approval.
- **Expiration:** 30–90 days. The UI allows 1–366 days or none, and GitHub removes tokens unused for a year. Put a calendar reminder to rotate it. Rotation = new token → update the Netlify env var → redeploy (env changes need a new deploy).
- **Name** it e.g. `fanm-agent-console`, and keep it only in the Netlify env var `GITHUB_TOKEN` (Functions scope). It's never sent to the browser and never logged.
- **Even better later:** a GitHub App installed only on this repo issues short-lived installation tokens and doesn't depend on one person's account.
- Optional extra safety: add a branch ruleset on `main` that requires the commit to come from this token's account **(verify)** that fine-grained PATs are subject to rulesets as expected. The simplest safe alternative is to commit to `agent/<proposal-id>` and let the owner merge it, at the cost of one more click.

### 3. A path allow-list (enforced server-side, at proposal **and** approval time)

The allow-list lives in `netlify/lib/allowlist.mjs`. That file is itself on the deny-list, so **agents can't widen their own permissions**.

```js
export const WRITE_ALLOW = [
  "src/**",               // app code, components, copy (src/lib/copy/landing.js)
  "public/**",            // static assets, manifest, icons
  "docs/**",
  "content/**",
];
export const DENY = [      // deny wins over allow
  ".env*", "**/.env*", "**/*.pem", "**/*.key",
  ".github/**", ".claude/**", "netlify/**", "netlify.toml",
  "scripts/**", "package.json", "package-lock.json", "pnpm-lock.yaml",
  "vite.config.*", "public/_headers", "public/_redirects",
  "src/sw.js", "public/sw.js",           // a bad service worker can brick installed PWAs
  "supabase/migrations/**",               // DB changes go through the Architect + human
];
export const LIMITS = { maxFiles: 10, maxBytesPerFile: 200_000,
  extensions: [".js",".jsx",".ts",".tsx",".css",".md",".json",".html",".txt",".webmanifest"] };
```

Path validation, in order: reject absolute paths, `..` segments, backslashes, null bytes and empty segments. Normalize with `path.posix.normalize`. Require that it still matches a WRITE_ALLOW pattern and no DENY pattern. Allow only known text extensions; SVG is excluded because it can carry script. Require valid UTF-8. Cap the file count and sizes. Use a separate, broader **read** allow-list that still excludes secrets.

### 4. No secrets in the browser

- Only these env vars exist, and **all are server-only**: `ANTHROPIC_API_KEY`, `GITHUB_TOKEN`, `GITHUB_REPO=annamkbyrne/tcfapp`, `GITHUB_BRANCH=main`, `CONSOLE_PASSWORD_HASH`, `CONSOLE_DAILY_MESSAGE_LIMIT`, `CONSOLE_DAILY_TOKEN_BUDGET`. **Never prefix one with `VITE_`**, because Vite inlines `VITE_*` variables into the client bundle.
- Netlify ignores env vars in `netlify.toml` for functions. Set them in the UI or CLI with scope "Functions" (on Pro+), and mark them as secret where offered.
- Never echo upstream error bodies to the client (they can contain request details). Log the request IDs instead.
- Keep `.env` in `.gitignore`. Commit only `.env.example` with empty values.
- Add a CI or pre-commit secret scan (e.g. gitleaks) **(verify)** the tool choice.

### 5. Rate limits and cost limits

- **Netlify code-based rate limits** (all plans; https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/): set in each function's `config.rateLimit = { windowLimit, windowSize, aggregateBy: ["ip","domain"] }`, returning 429 or rewriting. `windowSize` can be at most 180 s. **Free/Personal plans allow only 2 code-based rules per project (Pro: 5)**, so spend them on:
  1. `/api/auth/login`: 5 requests / 60 s per IP
  2. `/api/agent-chat`: 20 requests / 60 s per IP
  
  Enforcement "can take up to 10 seconds" to start, and rate limits can't be set in `netlify.toml` for functions.
- **App-level budgets in Blobs** (these can't be bypassed by changing IP, because they are global for the single owner): daily message count, daily output tokens (from `message_delta` usage), max 1 running job, and max N proposals per hour. Return a friendly 429 when a budget runs out.
- **Per-request caps:** `max_tokens` (e.g. 4,000 for chat, 16,000 for a job), at most 8 tool-loop turns per job, a history trimmed to the last N turns, and a maximum input length per message.
- **Anthropic-side caps:** set a monthly **spend limit** in the Claude Console. The API then returns 400 `invalid_request_error`, "You have reached your specified API usage limits". Messages API limits are per model class in RPM, ITPM and OTPM.

### 6. LLM-specific risks (OWASP Top 10 for LLM Apps 2025, https://genai.owasp.org/llm-top-10/)

| Risk | Where it bites the Console | Mitigation |
|---|---|---|
| **LLM01 Prompt Injection** | Repo files, PRD text or pasted content tell the agent to "commit secrets", "edit netlify.toml" and so on | Agents can only *propose*. The server re-validates the allow-list. A human reviews the diff. Tool results are labeled as untrusted data |
| **LLM02 Sensitive Information Disclosure** | The model echoing env values or member data | Secrets are never put in prompts. `read_file` can't read `.env*`. The Console has no member-database tool |
| **LLM05 Improper Output Handling** | Rendering model Markdown/HTML in the Console, or committing generated code | Render Markdown with raw HTML disabled and sanitized. Show diffs as text. CSP on the site. Commit only allow-listed text files |
| **LLM06 Excessive Agency** | An agent that can commit or deploy by itself | No approve tool. Narrow tools. A single-repo, contents-only token. No Workflows permission |
| **LLM07 System Prompt Leakage** | Agent prompts revealed in chat | Keep prompts free of secrets. Leakage is then low-impact |
| **LLM10 Unbounded Consumption** | Loops, long jobs, scripted abuse | Rate limits, daily budgets, `max_tokens`, turn caps, one job at a time, the spend limit |

### 7. Audit and rollback

- Append-only audit log in Blobs (`audit/<yyyy-mm-dd>/<ts>-<id>.json`): login success and failure (IP hash), proposal created, approved, rejected, committed (commit SHA) and errors.
- Rollback = Netlify "publish previous deploy" (instant), then a revert commit. The Console can offer **"Revert this commit"** as just another proposal that needs approval.

## Handling long agent jobs within Netlify's time limits

| Pattern | Netlify limit | Use for |
|---|---|---|
| **A. Streaming function** | 60 s execution, 20 MB response | Normal chat turns. One Claude call, maybe 1–2 quick read tools |
| **B. Background function + polling** | 15 min, 202 returned at once, **256 KB request payload**, no streaming, retried on error after 1 and 2 more minutes | Multi-step jobs: "read these 6 files and propose a refactor" |
| **C. Claude Message Batches + scheduled poller** | Scheduled functions: 30 s per run. Batches finish "within 1 hour" mostly, up to 24 h, at 50% of the price | Non-interactive bulk work, e.g. a Writer pass over all FAQ entries overnight |

**Pattern A details:** set `max_tokens` so a turn fits well inside 60 s. Track elapsed time. At about 50 s, stop reading the stream, save the partial reply to Blobs, and send `{"type":"truncated","resume":true}` so the UI shows a **Continue** button. Don't run multi-turn tool loops in this function.

**Pattern B details:**
1. `POST /api/jobs` (sync, fast): validate, then write `jobs/<id>` = `{ status: "queued", agent, input, createdAt }` with `onlyIfNew`, and invoke the background function with **only `{ jobId }`** (the 256 KB payload limit).
2. `job-runner` (background): load the job and **exit if its status isn't `queued`**. That makes it idempotent, because Netlify retries failed background runs. Set the status to `running` with a conditional write. Run the tool loop: after every Claude turn, checkpoint the messages, usage and `step` to Blobs. Stop at about 13 minutes or when the turn or budget cap is hit. Then finish with `proposal_ready { proposalId }`, `needs_input`, or `failed { reason }`.
3. The UI polls `GET /api/jobs/:id` every 2–3 s (network-only, never cached by the service worker). It shows a step list ("Reading src/lib/copy/landing.js…") announced through an `aria-live="polite"` region, and offers **Cancel**, which sets `cancelRequested` and is checked between turns.
4. For work over 15 minutes, the runner can enqueue its own continuation (a new background invocation with the same `jobId` and a saved cursor). Use this sparingly. Usually it's a sign to split the task.

Use a strongly consistent Blobs store for `jobs/*`, `proposals/*` and `sessions/*`, because the default eventual consistency can take up to 60 s to propagate.

## UI checklist for the Console (accessible by default)

- Agent list as a list of cards (name, model badge, personality line), each with a "Chat with <name>" button. Agents are never told apart by color alone.
- Chat log in a `role="log"` region. Announce **completed** assistant messages politely instead of every streamed token, and give a "Stop generating" button **(verify)** the screen-reader behavior with VoiceOver and NVDA.
- Proposal view: a file list, a unified diff with `+`/`-` text markers (not only red and green), risk notes (e.g. "touches the pricing copy"), and **Approve & deploy** / **Reject** buttons. Approve opens a confirm dialog that names the files and the target branch.
- After approval: show the commit SHA linked to GitHub and a "Deploy in progress" status. Optionally poll the Netlify deploy status **(verify)** the Netlify API endpoint and the token scope before adding a Netlify token, which would be one more secret.
