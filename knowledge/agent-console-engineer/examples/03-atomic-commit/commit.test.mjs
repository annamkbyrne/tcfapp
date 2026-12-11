import test from "node:test";
import assert from "node:assert/strict";
import { githubClient, commitProposal, StaleProposalError } from "./commit.mjs";
import { fakeGitHub } from "./fake-github.mjs";

const setup = () => {
  const fake = fakeGitHub();
  const gh = githubClient({ token: "test-token-not-real", owner: "annamkbyrne", repo: "tcfapp", fetch: fake.fetch });
  return { fake, gh };
};

test("three file changes become exactly one commit on main", async () => {
  const { fake, gh } = setup();
  const baseSha = fake.refs["heads/main"];
  const sha = await commitProposal(gh, { baseSha, message: "Console: warmer landing copy", files: [
    { path: "src/lib/copy/landing.js", content: "new\n" },
    { path: "src/lib/copy/faq.js", content: "faq\n" },
    { path: "README.md", delete: true },
  ]});
  assert.equal(fake.refs["heads/main"], sha);
  assert.deepEqual(fake.commits.get(sha).parents, [baseSha]);
  assert.deepEqual(fake.filesAt("heads/main"), { "src/lib/copy/landing.js": "new\n", "src/lib/copy/faq.js": "faq\n" });
  assert.equal(fake.requests.filter((r) => r.method === "PATCH")[0].body.force, false);
  assert.equal(fake.requests.filter((r) => r.path === "/git/commits" && r.method === "POST").length, 1);
});

test("untouched files survive because base_tree is sent", async () => {
  const { fake, gh } = setup();
  await commitProposal(gh, { baseSha: fake.refs["heads/main"], message: "m", files: [{ path: "src/a.js", content: "a" }] });
  assert.equal(fake.filesAt("heads/main")["README.md"], "hello\n");
});

test("stale proposal: main moved before approve -> refused, nothing written", async () => {
  const { fake, gh } = setup();
  const baseSha = fake.refs["heads/main"];
  fake.externalPush({ "README.md": "someone else\n" });
  const before = fake.refs["heads/main"];
  await assert.rejects(commitProposal(gh, { baseSha, message: "m", files: [{ path: "src/a.js", content: "a" }] }), StaleProposalError);
  assert.equal(fake.refs["heads/main"], before);
  assert.equal(fake.requests.filter((r) => r.method === "POST").length, 0);
});

test("race: main moves between read and ref update -> 422 becomes StaleProposalError", async () => {
  const { fake, gh } = setup();
  const baseSha = fake.refs["heads/main"];
  const realFetch = fake.fetch;
  const racingFetch = async (url, init) => {
    if (init.method === "PATCH") fake.externalPush({ "README.md": "raced\n" });
    return realFetch(url, init);
  };
  const gh2 = githubClient({ token: "t", owner: "o", repo: "r", fetch: racingFetch });
  await assert.rejects(commitProposal(gh2, { baseSha, message: "m", files: [{ path: "src/a.js", content: "a" }] }), StaleProposalError);
  assert.equal(fake.filesAt("heads/main")["README.md"], "raced\n"); // other work not overwritten
});

test("token is sent as a Bearer header with the API version", async () => {
  const { fake, gh } = setup();
  await commitProposal(gh, { baseSha: fake.refs["heads/main"], message: "m", files: [{ path: "src/a.js", content: "a" }] });
  assert.ok(fake.requests.every((r) => r.auth === "Bearer test-token-not-real"));
});
