// Error-message rewrites for Fanm. Each pair: what a first draft said, and what ships.
// Rules: HIG Writing (close to the problem, no blame, say how to fix it, no "oops", no "we", not robotic).
export const rewrites = [
  {
    where: 'Scorecard, no answer chosen',
    before: 'Error: required field.',
    after: 'Choose an answer to continue. "Prefer not to say" is fine.',
    why: 'Says what to do and offers the honest way out.',
  },
  {
    where: 'Email field on the results screen',
    before: 'Invalid email',
    after: 'Enter an email like name@example.com.',
    why: 'HIG: "Avoid robotic error messages … like \'Invalid name.\'" Show the format.',
  },
  {
    where: 'Matches failed to load (offline or a Function error)',
    before: "Oops! We're having trouble loading your matches.",
    after: 'Unable to load matches. Check your connection and try again. Your answers stay on this device.',
    why: 'HIG: no interjections and no "we". The last sentence removes the fear of losing work.',
  },
  {
    where: 'Assistant hit its daily budget (HTTP 429 from the Function)',
    before: 'Rate limit exceeded (429).',
    after: 'The assistant is resting until tomorrow. Try again after 9 a.m., or browse funding programs now.',
    why: 'No status codes or jargon (W3C). It gives a time and an alternative.',
  },
  {
    where: 'Agent Console, proposal is stale (file changed since)',
    before: 'Conflict: sha mismatch. Commit failed.',
    after: 'This file changed after the agent proposed the edit. Ask the agent to propose again.',
    why: 'Uses the reviewer\'s words, not Git\'s, and gives the one next step. (Console copy follows the same rules.)',
  },
];

export default { errors: Object.fromEntries(rewrites.map((r, i) => [`e${i + 1}`, r.after])) };
