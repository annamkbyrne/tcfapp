import { QUESTIONS, isValidAnswers } from '../../src/lib/scorecard/index.js';

export const COUNTIES = ['miami-dade', 'broward', 'palm-beach', 'elsewhere'];
const QUESTION_KEYS = Object.keys(QUESTIONS); // "1".."8"
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Returns { ok: true, answers, county } or { ok: false, fields }. Field names only, never values. */
export function validateRequest(body) {
  const fields = [];
  const a = body.answers;
  if (!isPlainObject(a)) {
    fields.push('answers');
  } else {
    for (const q of QUESTION_KEYS) {
      if (typeof a[q] !== 'string' || !has(QUESTIONS[q].options, a[q])) fields.push(`answers.${q}`);
    }
    if (Object.keys(a).some((k) => !QUESTION_KEYS.includes(k))) fields.push('answers');
    // Final gate is the shared scorer's own validator.
    if (fields.length === 0 && !isValidAnswers(a)) fields.push('answers');
  }
  let county = null;
  if (body.county !== undefined && body.county !== null) {
    if (typeof body.county === 'string' && COUNTIES.includes(body.county)) county = body.county;
    else fields.push('county');
  }
  return fields.length ? { ok: false, fields } : { ok: true, answers: a, county };
}
