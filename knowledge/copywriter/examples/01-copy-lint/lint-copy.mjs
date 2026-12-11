// Lints a Fanm copy module (src/lib/copy/*.js): walks every string and reports [path, rule, text].
// Rules come from ../../docs: HIG Writing (01), W3C WAI + digital.gov (02), FTC claims (03) and the PRD hard rules.

const FAIL = [
  ['no-funding-promise', /\b(guarantee[ds]?|guaranteed|get funded|you('ll| will) (get|receive|be approved)|you qualify|pre-?approved|free money|risk[- ]free)\b/i],
  ['no-first-only-claim', /\b(the|our) (first|only|#1|number one|best)\b|\bfirst[- ]ever\b|\bonly (platform|hub|place|community|app)\b/i],
  ['no-click', /\bclick(ing|ed)?\b/i],
  ['no-vague-link', /^(click here|here|read more|learn more|more)\.?$/i],
  ['no-interjection', /\b(oops|uh[- ]oh|whoops|yikes)\b/i],
  ['no-robotic-error', /^(invalid|error)\b|\binvalid (input|name|email|value)\b/i],
  ['no-payment-in-demo', /\b(card number|cvv|pay now|checkout)\b/i],
];
const WARN = [
  ['passive-voice', /\b(is|are|was|were|be|been|being)\s+\w+ed\b/i],
  ['hidden-verb', /\b(make a decision|provide assistance|conduct a review|submit an application|give consideration|reach a conclusion|take action on)\b/i],
];
const MAX_WORDS = 25;

// Outcome promises fail, with two exceptions (product-lead ruling, v1-acceptance section 14):
//  (a) the exact hero headline the founder approved (docs/decisions.md, 2026-12-11), and
//  (b) a sentence that denies a guarantee: a negation comes BEFORE the phrase ("doesn't guarantee", "nobody can promise"),
//      or it is a question that asks about it ("Does Fanm guarantee funding?").
// A negation AFTER the phrase does not count ("You will get funded, no problem" still fails).
const PROMISE_RE = FAIL.find(([rule]) => rule === 'no-funding-promise')[1];
const PRD_HEADLINE = /^everything you need to get funded\.?$/i;
const NEGATION = /\b(no|not|never|nobody|none|cannot)\b|n['’]t\b/i;
const QUESTION = /^(does|do|will|can|is|are)\b[^?]*\?$/i;

function promiseHit(text) {
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    const s = sentence.trim();
    if (PRD_HEADLINE.test(s) || QUESTION.test(s)) continue;
    const m = PROMISE_RE.exec(s);
    if (!m) continue;
    if (NEGATION.test(s.slice(0, m.index))) continue;
    return true;
  }
  return false;
}

function* walk(node, path = []) {
  if (typeof node === 'string') yield [path.join('.'), node];
  else if (typeof node === 'function') yield [path.join('.'), node('SAMPLE_VALUE')];
  else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) yield* walk(v, [...path, k]);
}

export function lintCopy(copy) {
  const out = [];
  for (const [path, text] of walk(copy)) {
    const add = (level, rule) => out.push({ level, path, rule, text });
    for (const [rule, re] of FAIL) {
      if (rule === 'no-funding-promise' ? promiseHit(text) : re.test(text)) add('fail', rule);
    }
    for (const [rule, re] of WARN) if (re.test(text)) add('warn', rule);
    // HIG: never "we" in errors or system messages.
    if (/(^|\.)errors?\./.test(path) && /\bwe(['’](re|ve|ll))?\b/i.test(text)) add('fail', 'no-we-in-errors');
    // Errors must tell people what to do: a second sentence or an imperative verb.
    if (/(^|\.)errors?\./.test(path) && !/\b(try|check|choose|enter|use|add|pick|tap|select|refresh|wait|go|ask|finish|start|open|browse)\b/i.test(text)) add('fail', 'error-needs-a-next-step');
    // PRD: demo data is labelled SAMPLE.
    if (/(^|\.)demo\./.test(path) && !/\bSAMPLE\b/.test(text)) add('fail', 'demo-needs-SAMPLE');
    for (const s of text.split(/(?<=[.!?])\s+/)) {
      const n = s.split(/\s+/).filter(Boolean).length;
      if (n > MAX_WORDS) add('fail', `sentence-over-${MAX_WORDS}-words (${n})`);
    }
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const mod = await import(new URL(process.argv[2], `file://${process.cwd()}/`).href);
  const results = lintCopy(mod.default ?? mod);
  for (const r of results) console.log(`${r.level.toUpperCase()} ${r.path} [${r.rule}] "${r.text}"`);
  const fails = results.filter((r) => r.level === 'fail').length;
  console.log(fails ? `${fails} failure(s)` : `PASS (${results.length} warning(s))`);
  process.exit(fails ? 1 : 0);
}
