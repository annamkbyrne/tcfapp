# GitHub REST: repository contents (get and update a file)

Source: https://docs.github.com/en/rest/repos/contents (API version 2026-03-10, read 2026-12-11)

All requests send `Accept: application/vnd.github+json`, `Authorization: Bearer <token>` and `X-GitHub-Api-Version: 2026-03-10`. The token is the single-repo fine-grained PAT, held only in a Functions env var.

## Get repository content

`GET /repos/{owner}/{repo}/contents/{path}?ref=<branch>`

- Fine-grained token permission: **Contents: read**.
- For a file, the response has `content` (Base64, with line breaks), `encoding: "base64"`, `sha` (the **blob** SHA) and `size`.
- Media types: `application/vnd.github.raw+json` gives raw file contents, and `application/vnd.github.object+json` gives a consistent object.
- Size limits: up to 1 MB, all features work. From 1 to 100 MB, only the `raw` and `object` types work (with `object`, `content` is `""` and `encoding` is `"none"`). Over 100 MB, the endpoint isn't supported.
- `ref` defaults to the default branch.

## Create or update file contents

`PUT /repos/{owner}/{repo}/contents/{path}`

- Fine-grained token permission: **Contents: write**. Editing `.github/workflows/**` also needs the **Workflows** permission. Fanm's token deliberately lacks it, so workflows can't be changed from the Console.
- Body: `message` (required), `content` (required, **Base64**), `sha` (**required when updating**: the blob SHA of the file being replaced), `branch`, and `committer`/`author` (each needs both `name` and `email`, or you get a 422).
- Status codes: 200 updated, 201 created, 404, **409 Conflict**, and 422 validation failed.
- If `sha` is not the current blob SHA, the write is refused. This is the optimistic-concurrency check: re-read the file and show the user a fresh diff.
- **Concurrency note from the docs:** using this endpoint and "Delete a file" (or two calls to it) *in parallel* makes the requests conflict. Call them serially.

## Why the Console uses the Git Database API for Approve

The contents endpoint makes **one commit per file**. A proposal that touches 3 files would give 3 commits, and a failure halfway leaves the branch half-changed. The Git Database endpoints (trees, commits, refs) give **one atomic commit** for any number of files. See `05-github-git-database-atomic-commit.md`. Use the contents endpoint for reads and single-file previews.
