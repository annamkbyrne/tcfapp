// A Console tool loop: Claude may read files and propose changes.
// propose_change only stores a proposal; nothing is committed here.
// Paths are checked against the allow-list inside the tool.

export const TOOLS = [
  {
    name: "read_file",
    description: "Read a text file from the Fanm repository. Use before proposing a change to it.",
    input_schema: {
      type: "object",
      properties: { path: { type: "string", description: "Repo-relative path, e.g. src/lib/copy/landing.js" } },
      required: ["path"],
      additionalProperties: false,
    },
  },
  {
    name: "propose_change",
    description: "Propose new full contents for one file. The user reviews a diff and must click Approve before anything is committed.",
    input_schema: {
      type: "object",
      properties: {
        path: { type: "string" },
        content: { type: "string", description: "The complete new file contents." },
        summary: { type: "string", description: "One line explaining the change." },
      },
      required: ["path", "content", "summary"],
      additionalProperties: false,
    },
  },
];

const ALLOW = [/^src\//, /^content\//, /^docs\//];
const DENY = [/^\.claude\//, /^netlify\//, /^netlify\.toml$/, /^scripts\//, /^\.github\//, /^public\/sw\.js$/, /\.env/];

export function pathAllowed(p) {
  if (typeof p !== "string" || p.includes("..") || p.startsWith("/") || p.includes("\\")) return false;
  if (DENY.some((r) => r.test(p))) return false;
  return ALLOW.some((r) => r.test(p));
}

export async function runToolLoop({ callClaude, repo, proposals, system, userText, maxTurns = 6 }) {
  const messages = [{ role: "user", content: userText }];
  for (let turn = 0; turn < maxTurns; turn++) {
    const res = await callClaude({ system, messages, tools: TOOLS });
    messages.push({ role: "assistant", content: res.content }); // unchanged
    if (res.stop_reason !== "tool_use") return { messages, final: res };

    const results = [];
    for (const block of res.content.filter((b) => b.type === "tool_use")) {
      try {
        results.push({ type: "tool_result", tool_use_id: block.id, content: await runTool(block, repo, proposals) });
      } catch (err) {
        results.push({ type: "tool_result", tool_use_id: block.id, content: String(err.message), is_error: true });
      }
    }
    messages.push({ role: "user", content: results }); // one result per tool_use, results first
  }
  throw new Error(`Tool loop stopped after ${maxTurns} turns`);
}

async function runTool(block, repo, proposals) {
  const { path } = block.input ?? {};
  if (!pathAllowed(path)) throw new Error(`Error: path not allowed: ${path}`);
  if (block.name === "read_file") {
    if (!(path in repo)) throw new Error(`Error: no such file: ${path}`);
    return repo[path];
  }
  if (block.name === "propose_change") {
    const id = `p_${proposals.length + 1}`;
    proposals.push({ id, path, content: block.input.content, summary: block.input.summary, status: "pending" });
    return `Proposal ${id} saved. It is waiting for the user to review and Approve.`;
  }
  throw new Error(`Error: unknown tool ${block.name}`);
}
