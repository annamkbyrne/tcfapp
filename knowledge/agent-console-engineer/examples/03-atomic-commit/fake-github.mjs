// In-memory fake of the 4 Git Database endpoints, enforcing the real rules
// we rely on: base_tree merge, sha:null deletes, content XOR sha, and
// fast-forward-only ref updates when force is false.
import { createHash } from "node:crypto";

const h = (s) => createHash("sha1").update(s).digest("hex");

export function fakeGitHub() {
  const trees = new Map(), commits = new Map(), requests = [];
  const root = h("tree0");
  trees.set(root, { "README.md": "hello\n", "src/lib/copy/landing.js": "old\n" });
  const c0 = h("commit0");
  commits.set(c0, { tree: root, parents: [], message: "init" });
  const refs = { "heads/main": c0 };
  const isAncestor = (anc, sha) => sha === anc || (commits.get(sha)?.parents ?? []).some((p) => isAncestor(anc, p));
  const json = (status, body) => ({ ok: status < 300, status, json: async () => body });

  async function fetch(url, init) {
    const path = new URL(url).pathname.replace(/^\/repos\/[^/]+\/[^/]+/, "");
    const body = init.body ? JSON.parse(init.body) : undefined;
    requests.push({ method: init.method, path, body, auth: init.headers.Authorization });
    let m;
    if (init.method === "GET" && (m = path.match(/^\/git\/ref\/(.+)$/)))
      return refs[m[1]] ? json(200, { ref: `refs/${m[1]}`, object: { type: "commit", sha: refs[m[1]] } }) : json(404, { message: "Not Found" });
    if (init.method === "GET" && (m = path.match(/^\/git\/commits\/(\w+)$/)))
      return commits.has(m[1]) ? json(200, { sha: m[1], tree: { sha: commits.get(m[1]).tree } }) : json(404, { message: "Not Found" });
    if (init.method === "POST" && path === "/git/trees") {
      const files = body.base_tree ? { ...trees.get(body.base_tree) } : {};
      for (const e of body.tree) {
        if (e.sha !== undefined && e.content !== undefined) return json(422, { message: "sha and content both set" });
        if (e.sha === null) { if (!(e.path in files)) return json(422, { message: "file does not exist" }); delete files[e.path]; }
        else files[e.path] = e.content;
      }
      const sha = h(JSON.stringify(files)); trees.set(sha, files);
      return json(201, { sha });
    }
    if (init.method === "POST" && path === "/git/commits") {
      const sha = h(JSON.stringify(body) + commits.size); commits.set(sha, { tree: body.tree, parents: body.parents ?? [], message: body.message });
      return json(201, { sha, tree: { sha: body.tree }, verification: { verified: false, reason: "unsigned" } });
    }
    if (init.method === "PATCH" && (m = path.match(/^\/git\/refs\/(.+)$/))) {
      if (!body.force && !isAncestor(refs[m[1]], body.sha)) return json(422, { message: "Update is not a fast forward" });
      refs[m[1]] = body.sha;
      return json(200, { ref: `refs/${m[1]}`, object: { sha: body.sha } });
    }
    return json(404, { message: "Not Found" });
  }
  const filesAt = (ref) => trees.get(commits.get(refs[ref]).tree);
  // Simulate someone else pushing to main.
  function externalPush(files) {
    const parent = refs["heads/main"]; const t = h("ext" + JSON.stringify(files));
    trees.set(t, { ...filesAt("heads/main"), ...files });
    const c = h("extc" + commits.size); commits.set(c, { tree: t, parents: [parent], message: "external" });
    refs["heads/main"] = c;
  }
  return { fetch, refs, commits, requests, filesAt, externalPush };
}
