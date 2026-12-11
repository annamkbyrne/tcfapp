// Scorecard scoring, exactly as PRD Part V Decision #13. Pure ESM: no DOM, no I/O.
// Imported by the client and by the Netlify Function (which re-computes every score).

export const QUESTION_IDS = [1, 2, 3, 4, 5, 6, 7, 8];
export const MAX_POINTS = 24;

export const QUESTIONS = {
  1: { max: 3, options: { 'not-yet': 0, 'sole-no-ein': 1, 'sole-ein': 2, 'llc-ein': 3 } },
  2: { max: 3, options: { mixed: 0, 'yes-but-mix': 1, 'business-only': 3 } },
  3: { max: 3, options: { 'not-yet': 0, sometimes: 1, monthly: 2, 'software-pl': 3 } },
  4: { max: 3, options: { none: 0, one: 2, 'two-plus': 3 } },
  5: { max: 3, options: { none: 0, 'under-2k': 1, '2k-10k': 2, 'over-10k': 3 } },
  6: { max: 3, options: { 'not-yet': 0, rough: 1, 'number-and-use': 2, 'written-budget': 3 } },
  7: { max: 3, options: { no: 0, 'in-head': 1, 'one-page': 2, 'plan-and-deck': 3 } },
  8: { max: 3, options: { 'dont-know': 0, 'under-600': 1, '600-679': 2, '680-plus': 3, 'prefer-not': 1 } },
};

// Easiest fix first; breaks ties between equally low questions.
export const TIE_ORDER = [2, 3, 1, 4, 6, 7, 8, 5];

export const STAGES = [
  { min: 0, max: 24, id: 'idea', label: 'I. Idea', plan: 'free-idea-checklist' },
  { min: 25, max: 49, id: 'launch', label: 'II. Launch', plan: 'member-founding' },
  { min: 50, max: 74, id: 'loan-ready', label: 'III. Loan-ready', plan: 'member-founding-90-days' },
  { min: 75, max: 89, id: 'funded', label: 'IV. Funded', plan: 'member-grant-writing' },
  { min: 90, max: 100, id: 'scale', label: 'V. Scale', plan: 'circle-giver-invite' },
];

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/** Points per question. Throws on a missing question or an unknown answer. */
export function points(answers) {
  if (answers === null || typeof answers !== 'object') throw new Error('answers must be an object');
  const per = {};
  for (const q of QUESTION_IDS) {
    const a = answers[q];
    if (a === undefined) throw new Error(`question ${q} not answered`);
    if (typeof a !== 'string' || !has(QUESTIONS[q].options, a)) throw new Error(`question ${q}: unknown answer ${String(a)}`);
    per[q] = QUESTIONS[q].options[a];
  }
  return per;
}

/** True when every question has a known answer. Never throws. */
export function isValidAnswers(answers) {
  try {
    points(answers);
    return true;
  } catch {
    return false;
  }
}

export function stageFor(value) {
  return STAGES.find((s) => value >= s.min && value <= s.max);
}

export function score(answers) {
  const per = points(answers);
  const total = QUESTION_IDS.reduce((sum, q) => sum + per[q], 0);
  const value = Math.round((total / MAX_POINTS) * 100);
  const stage = stageFor(value);
  // Lowest first; questions at full marks are never fixes; ties by TIE_ORDER.
  const topFixes = TIE_ORDER
    .filter((q) => per[q] < QUESTIONS[q].max)
    .sort((a, b) => per[a] - per[b] || TIE_ORDER.indexOf(a) - TIE_ORDER.indexOf(b))
    .slice(0, 3);
  return { total, score: value, stage: stage.id, stageLabel: stage.label, recommendedPlan: stage.plan, topFixes };
}
