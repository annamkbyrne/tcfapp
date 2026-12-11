// Commit an approved proposal (any number of files) as ONE commit using the
// GitHub Git Database API: ref -> commit -> tree(base_tree) -> commit -> ref(force:false).

export class StaleProposalError extends Error {}

export function githubClient({ token, owner, repo, fetch = globalThis.fetch }) {
  const base = `https://api.github.com/repos/${owner}/${repo}`;
  return async function gh(method, path, body) {
    const res = await fetch(base + path, {
      method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2026-03-10",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = res.status === 204 ? null : await res.json();
    if (!res.ok) {
      const err = new Error(`GitHub ${method} ${path} -> ${res.status}: ${data?.message}`);
      err.status = res.status;
      throw err;
    }
    return data;
  };
}

// proposal: { baseSha, message, files: [{ path, content } | { path, delete: true }] }
export async function commitProposal(gh, proposal, branch = "main") {
  const ref = await gh("GET", `/git/ref/heads/${branch}`);
  if (ref.object.sha !== proposal.baseSha) {
    throw new StaleProposalError(`main moved from ${proposal.baseSha.slice(0, 7)} to ${ref.object.sha.slice(0, 7)}`);
  }
  const head = await gh("GET", `/git/commits/${proposal.baseSha}`);
  const tree = await gh("POST", "/git/trees", {
    base_tree: head.tree.sha, // without this every other file would be deleted
    tree: proposal.files.map((f) =>
      f.delete
        ? { path: f.path, mode: "100644", type: "blob", sha: null }
        : { path: f.path, mode: "100644", type: "blob", content: f.content }),
  });
  const commit = await gh("POST", "/git/commits", {
    message: proposal.message,
    tree: tree.sha,
    parents: [proposal.baseSha],
  });
  try {
    await gh("PATCH", `/git/refs/heads/${branch}`, { sha: commit.sha, force: false });
  } catch (err) {
    if (err.status === 422 || err.status === 409) throw new StaleProposalError("not a fast-forward: main changed during approve");
    throw err;
  }
  return commit.sha;
}
