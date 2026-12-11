// Parses scorecard.feature with the official Gherkin parser and checks that the
// acceptance criteria agree with the PRD scoring rules (so QA can automate them as written).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { AstBuilder, GherkinClassicTokenMatcher, Parser } = require('@cucumber/gherkin');
const { IdGenerator } = require('@cucumber/messages');

const text = readFileSync(new URL('./scorecard.feature', import.meta.url), 'utf8');
const doc = new Parser(new AstBuilder(IdGenerator.uuid()), new GherkinClassicTokenMatcher()).parse(text);
const feature = doc.feature;

const STAGES = [[0, 24, 'I. Idea'], [25, 49, 'II. Launch'], [50, 74, 'III. Loan-ready'], [75, 89, 'IV. Funded'], [90, 100, 'V. Scale']];
const stageFor = (s) => STAGES.find(([lo, hi]) => s >= lo && s <= hi)[2];

const rules = feature.children.filter((c) => c.rule).map((c) => c.rule);
const scenarios = rules.flatMap((r) => r.children.filter((c) => c.scenario).map((c) => c.scenario));
const problems = [];
for (const s of scenarios) {
  const n = s.steps.length + 1; // + the Background step
  if (n < 3 || n > 6) problems.push(`"${s.name}" has ${n} steps (aim for 3-5)`);
  if (!s.steps.some((st) => st.keyword.trim() === 'Then')) problems.push(`"${s.name}" has no Then`);
}
const outline = scenarios.find((s) => s.examples.length);
const [header, ...rows] = [outline.examples[0].tableHeader, ...outline.examples[0].tableBody].map((r) => r.cells.map((c) => c.value));
for (const row of rows) {
  const o = Object.fromEntries(header.map((h, i) => [h, row[i]]));
  const score = Math.round((Number(o.points) / 24) * 100);
  if (score !== Number(o.score)) problems.push(`points ${o.points}: table says ${o.score}, rule gives ${score}`);
  if (stageFor(score) !== o.stage) problems.push(`score ${score}: table says ${o.stage}, rule gives ${stageFor(score)}`);
}
const hardRule = rules.some((r) => /never promise funding/i.test(r.name));
if (!hardRule) problems.push('no hard-rule Rule (never promise funding)');

console.log(`Feature "${feature.name}": ${rules.length} rules, ${scenarios.length} scenarios, ${rows.length} outline rows, tags ${feature.tags.map((t) => t.name).join(' ')}`);
problems.forEach((p) => console.log('FAIL', p));
console.log(problems.length ? `${problems.length} problem(s)` : 'PASS');
process.exit(problems.length ? 1 : 0);
