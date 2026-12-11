// Validates a Fanm statistic record. PRD: "every stat has a source and a verified date".
// Rules from docs/03-fed-small-business-credit-survey.md.
export const REVERIFY_DAYS = 180;

export function checkStat(s, today = new Date()) {
  const p = [];
  for (const f of ['id', 'display', 'value', 'unit', 'population', 'surveyYear', 'quote', 'source', 'verifiedOn']) {
    if (s[f] === undefined || s[f] === '') p.push(`missing ${f}`);
  }
  const src = s.source ?? {};
  for (const f of ['title', 'publisher', 'published', 'url']) if (!src[f]) p.push(`missing source.${f}`);
  if (src.url && !/^https:\/\//.test(src.url)) p.push('source.url must be https');
  if (src.url && new URL(src.url).pathname === '/') p.push('source.url must be the report page, not a home page');

  // The number we show must be the number the source states.
  const num = String(s.value);
  if (s.quote && !s.quote.includes(s.unit === 'percent' ? `${num}%` : num)) p.push(`quote does not contain ${num}${s.unit === 'percent' ? '%' : ''}`);
  if (s.display && !s.display.includes(s.unit === 'percent' ? `${num}%` : num)) p.push('display text does not show the same number');
  if (s.unit === 'percent' && (s.value < 0 || s.value > 100)) p.push('percent out of range');

  // Survey year and publication year are different things; the survey can't be after publication.
  if (src.published && s.surveyYear > new Date(src.published).getUTCFullYear()) p.push('surveyYear is after the publication date');

  const age = (today - new Date(s.verifiedOn)) / 86_400_000;
  if (Number.isNaN(age)) p.push('verifiedOn is not a date');
  else if (age < 0) p.push('verifiedOn is in the future');
  else if (age > REVERIFY_DAYS) p.push(`stale: verified ${Math.floor(age)} days ago`);

  // No hype and no "first/only" in the display line (PRD hard rules).
  if (/\b(first|only|guarantee[sd]?|always|never fails)\b/i.test(s.display ?? '')) p.push('display uses a banned claim word');
  return p;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { readFileSync } = await import('node:fs');
  const s = JSON.parse(readFileSync(process.argv[2] ?? new URL('./stat.json', import.meta.url), 'utf8'));
  const p = checkStat(s);
  p.forEach((x) => console.log('FAIL', x));
  console.log(p.length ? `${p.length} problem(s)` : `PASS ${s.id}`);
  process.exit(p.length ? 1 : 0);
}
