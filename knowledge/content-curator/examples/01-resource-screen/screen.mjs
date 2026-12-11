// Screens a funding resource before it reaches members.
// Rules from docs/01-ftc-government-grant-scams.md, docs/02-sba-grants-and-loans.md and the PRD hard rules.
// Returns { verdict: 'accept' | 'review' | 'reject', reasons: [...] }.

const MAX_AGE_DAYS = 180;
const GOV_HOST = /(^|\.)(gov|mil)$/i;

const REJECT_TEXT = [
  [/\b(application|processing|release|registration|unlock)\s+fee\b|\bpay\b.{0,30}\bto (apply|receive|claim)\b/i, 'charges an up-front fee (FTC: "don\'t pay any up-front fees")'],
  [/\b(buy|purchase|order)\b.{0,30}\b(list|directory|database) of (government )?grants\b/i, 'sells a list of grants (FTC: the full federal list at grants.gov is free)'],
  [/\b(gift card|cash reload|wire transfer|western union|bitcoin|crypto(currency)?)\b/i, 'asks for payment by gift card, wire or crypto (FTC: "always a scam")'],
  [/\b(guaranteed|you (already )?qualify|pre-?approved|free money|can'?t lose)\b/i, 'promises approval or free money'],
  [/\b(social security number|ssn|bank account (number|details))\b.{0,40}\b(qualify|eligib)/i, 'asks for an SSN or bank details to check eligibility'],
  [/\bfederal grants administration\b/i, 'names an agency the FTC says does not exist'],
  [/\bSBA\b.{0,40}\bgrants?\b.{0,40}\b(start|starting|expand|expanding|launch)\b/i, 'claims an SBA grant to start or expand a business (SBA: "does not provide grants for starting and expanding a business")'],
];
const RACE = /\b(black|african[- ]american|hispanic|latin[ao]x?|asian|white|minority)[- ](owned|only|founders?|women|entrepreneurs?)\b|\b(race|ethnicity)\b/i;
const GOV_CLAIM = /\b(government|federal|state of florida|u\.s\. department|sba|grants\.gov)\b/i;

export function screen(resource, today = new Date()) {
  const reasons = [];
  let verdict = 'accept';
  const raise = (level, why) => {
    reasons.push(`${level}: ${why}`);
    if (level === 'reject' || verdict === 'accept') verdict = level === 'reject' ? 'reject' : 'review';
  };

  for (const f of ['name', 'type', 'url', 'description', 'eligibility', 'source', 'verifiedOn']) {
    if (!resource[f]) raise('reject', `missing ${f}`);
  }
  if (!['grant', 'loan', 'competition', 'program', 'support'].includes(resource.type)) raise('reject', `unknown type ${resource.type}`);

  let host = '';
  try {
    const u = new URL(resource.url);
    host = u.hostname;
    if (u.protocol !== 'https:') raise('reject', 'url is not https');
  } catch { raise('reject', 'url is not a valid URL'); }

  if (resource.source && !/^https:\/\//.test(resource.source)) raise('reject', `source must be an https link, got "${resource.source}"`);

  const text = `${resource.name} ${resource.description} ${resource.eligibility} ${resource.howToApply ?? ''}`;
  for (const [re, why] of REJECT_TEXT) if (re.test(text)) raise('reject', why);
  if (resource.feeUsd > 0) raise('reject', `fee of $${resource.feeUsd} to apply`);

  if (resource.issuer === 'government' && host && !GOV_HOST.test(host)) {
    raise('reject', `claims to be government but ${host} is not .gov or .mil`);
  } else if (resource.issuer !== 'government' && GOV_CLAIM.test(resource.name) && host && !GOV_HOST.test(host)) {
    raise('review', `name sounds governmental but ${host} is not .gov; confirm who runs it`);
  }

  // PRD: eligibility is never by race. Fanm never filters members by race, and a race-restricted program is held for legal review.
  if (RACE.test(resource.eligibility)) raise('review', 'eligibility mentions race or ethnicity; hold for review, and never use it to filter members');

  if (resource.contactedUs === 'unsolicited') raise('review', 'reached us through an unsolicited message (FTC: the government will not get in touch out of the blue)');

  const age = (today - new Date(resource.verifiedOn)) / 86_400_000;
  if (Number.isNaN(age)) raise('reject', 'verifiedOn is not a date');
  else if (age < 0) raise('reject', 'verifiedOn is in the future');
  else if (age > MAX_AGE_DAYS) raise('review', `last verified ${Math.floor(age)} days ago (limit ${MAX_AGE_DAYS})`);

  if (resource.deadline && new Date(resource.deadline) < today) raise('reject', `deadline ${resource.deadline} has passed`);
  return { verdict, reasons };
}
