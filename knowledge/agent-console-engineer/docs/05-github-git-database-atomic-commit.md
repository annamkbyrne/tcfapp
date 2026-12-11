# GitHub REST: Git Database (trees, commits, refs) for one atomic commit

Sources (API version 2026-03-10, read 2026-12-11):
- Trees: https://docs.github.com/en/rest/git/trees
- Commits: https://docs.github.com/en/rest/git/commits
- References: https://docs.github.com/en/rest/git/refs

Every endpoint below works with fine-grained PATs. Reads need **Contents: read**, and creating trees, commits or refs needs **Contents: write**.

## 1. Get the branch head: `GET /repos/{owner}/{repo}/git/ref/heads/main`

- The `:ref` must be `heads/<branch>` or `tags/<tag>`. A missing ref returns **404**.
- The response has `object.sha`, the current head commit SHA. Remember it as `baseSha`. It is the proposal's base.

## 2. Get the head commit: `GET /repos/{owner}/{repo}/git/commits/{commit_sha}`

- The response has `tree.sha`, the root tree of that commit. Use it as `base_tree`.

## 3. Create a tree: `POST /repos/{owner}/{repo}/git/trees`

- Body: `base_tree` (the tree SHA from step 2) and `tree`, an array of `{path, mode, type, sha | content}`.
  - `mode`: `100644` file, `100755` executable, `040000` subdirectory, `160000` submodule, `120000` symlink.
  - `type`: `blob`, `tree` or `commit`.
  - Give **either** `sha` **or** `content`, not both (both returns an error). With `content`, GitHub writes the blob for you.
  - `sha: null` **deletes** the path. Deleting a file that does not exist returns an error.
- **Always pass `base_tree`.** Without it the new tree has only the listed entries, and the commit would show every other file as deleted.
- Status codes: 201, 403, 404, 409 and 422.

## 4. Create a commit: `POST /repos/{owner}/{repo}/git/commits`

- Body: `message` (required), `tree` (required, the SHA from step 3), and `parents` (`[baseSha]` for a normal commit; omitting it makes a *root* commit, which is never what we want). `author` and `committer` are optional. The default is the authenticated user.
- The response has `sha` (the new commit) and `verification` (`reason: "unsigned"` for API commits without a signature).
- Status codes: 201, 404, 409 and 422.

## 5. Move the branch: `PATCH /repos/{owner}/{repo}/git/refs/heads/main`

- Body: `sha` (the new commit) and `force`. **Leave `force` false (the default).** It "will make sure you're not overwriting work": the update is only accepted as a fast-forward.
- If someone pushed to `main` after `baseSha` was read, the new commit's parent is no longer the head, the fast-forward check fails, and GitHub refuses (422). The Console then marks the proposal **stale** and asks for a re-propose. It never force-updates.
- Status codes: 200, 409 and 422.

## Other notes

- A tree read with `?recursive=1` can be `truncated: true` (the limit is 100,000 entries or 7 MB). Fanm's repo is far below that.
- You can't create refs in an empty repository.
- Deleting the default branch via `DELETE /git/refs/...` returns 422.

## The whole flow (what `examples/03-atomic-commit` implements)

```
baseSha  = GET ref heads/main            -> object.sha
baseTree = GET commit baseSha            -> tree.sha
newTree  = POST trees {base_tree, tree:[…changed files…]}
commit   = POST commits {message, tree:newTree, parents:[baseSha]}
           PATCH refs/heads/main {sha:commit, force:false}
           -> 200 done | 422 => proposal is stale
```
