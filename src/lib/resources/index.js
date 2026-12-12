// Verified-programs list for /resources and the Scorecard results.
// Pure ESM: no DOM, no network, no storage. The data is content/resources.json, bundled at build time.
// content/** is treated as future-untrusted input (docs/security/v1.1-notes.md RJ-1 to RJ-7): every record is
// validated here, anything invalid is dropped, and only plain text with length caps ever reaches the UI.
import { STAGES } from '../scorecard/index.js';

export const COUNTIES = ['miami-dade', 'broward', 'palm-beach'];
const WIDE = ['statewide', 'national'];            // programs open to every county
export const STAGE_IDS = STAGES.map((s) => s.id);

// File types fall into four groups. Anything else is "other" and sorts last.
export const TYPE_GROUPS = ['help', 'grant', 'pitch', 'loan'];
const GROUP_OF = { advising: 'help', program: 'help', grant: 'grant', pitch: 'pitch', event: 'pitch', loan: 'loan', microloan: 'loan', accelerator: 'other' };
// Own-key lookups only: "__proto__", "constructor" and the like must never resolve to something on Object.prototype.
const own = (obj, key) => typeof key === 'string' && Object.hasOwn(obj, key);
export const isKnownType = (type) => own(GROUP_OF, type);
export const typeGroup = (type) => (own(GROUP_OF, type) ? GROUP_OF[type] : 'other');

// Group priority per stage (AC-MATCH-1). Ranking uses stage and county only, never her answers or `fixes`.
export const PRIORITY = {
  idea: ['help', 'pitch', 'grant', 'loan'],
  launch: ['help', 'grant', 'pitch', 'loan'],
  'loan-ready': ['loan', 'help', 'grant', 'pitch'],
  funded: ['grant', 'loan', 'pitch', 'help'],
  scale: ['loan', 'pitch', 'grant', 'help'],
};

export const MIN_RECORDS_FOR_FILTERS = 8;
export const STALE_DAYS = 60;

const CAPS = { name: 160, org: 200, eligibility: 600, amount: 200, cost: 200, url: 300, fee_screen: 400 };
const ID_RE = /^[a-z0-9-]{3,64}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SHORTENERS = /(^|\.)(bit\.ly|t\.co|tinyurl\.com|goo\.gl|ow\.ly|is\.gd|buff\.ly|rebrand\.ly|cutt\.ly)$/i;

/** https only; no credentials, no IP-literal hosts, no URL shorteners. */
export function isSafeUrl(value) {
  if (typeof value !== 'string' || value.length > CAPS.url) return false;
  let u;
  try { u = new URL(value); } catch { return false; }
  if (u.protocol !== 'https:' || u.username || u.password) return false;
  const host = u.hostname.replace(/\.$/, '').toLowerCase(); // "bit.ly." is the same host as "bit.ly"
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[')) return false;
  return !SHORTENERS.test(host);
}

const plain = (v, cap) => typeof v === 'string' && v.trim().length > 0 && v.length <= cap && !/[<>]/.test(v);
const optionalPlain = (v, cap) => v == null || plain(v, cap);

/** Is `iso` a real YYYY-MM-DD date? With `today`, it must also not be after it. */
function validDate(iso, today) {
  if (typeof iso !== 'string' || !DATE_RE.test(iso)) return false;
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso) return false;
  return today ? d.getTime() <= today.getTime() : true;
}

/** Validate one raw record. Returns a clean plain-text record, or null to drop it. */
export function cleanRecord(r, today = new Date()) {
  if (!r || typeof r !== 'object' || r.status !== 'live') return null;
  if (typeof r.id !== 'string' || !ID_RE.test(r.id) || r.id.startsWith('test-')) return null;
  if (!plain(r.name, CAPS.name) || !plain(r.org, CAPS.org) || !plain(r.eligibility, CAPS.eligibility)) return null;
  if (!optionalPlain(r.amount, CAPS.amount) || !optionalPlain(r.cost, CAPS.cost)) return null;
  if (!isSafeUrl(r.url) || !validDate(r.verified, today)) return null;
  if (!optionalPlain(r.fee_screen, CAPS.fee_screen)) return null;
  if (r.reverify_by != null && !validDate(r.reverify_by)) return null;
  if (!isKnownType(r.type)) return null;
  if (r.fee_screen_result !== 'pass') return null; // a live record must have passed the fee screen; anything else never shows
  if (!validDate(r.fee_screened, today)) return null;
  if (!Array.isArray(r.counties) || r.counties.length === 0 || !r.counties.every((c) => COUNTIES.includes(c) || WIDE.includes(c))) return null;
  let stages = null; // no `stages` means "fits every stage"
  if (r.stages != null) {
    if (!Array.isArray(r.stages) || !r.stages.every((s) => STAGE_IDS.includes(s))) return null;
    stages = [...r.stages];
  }
  return {
    id: r.id, name: r.name, org: r.org, type: r.type, group: typeGroup(r.type),
    counties: [...r.counties], stages,
    amount: r.amount ?? null, cost: r.cost ?? null,
    eligibility: r.eligibility, url: r.url, verified: r.verified,
    feeScreen: r.fee_screen ?? null, feeScreened: r.fee_screened ?? null, reverifyBy: r.reverify_by ?? null,
  };
}

/** Clean a raw file: only live, valid records survive; duplicate ids keep the first. */
export function adapt(file, today = new Date()) {
  const list = Array.isArray(file?.resources) ? file.resources : [];
  const seen = new Set();
  const out = [];
  for (const raw of list) {
    const rec = cleanRecord(raw, today);
    if (!rec || seen.has(rec.id)) continue;
    seen.add(rec.id);
    out.push(rec);
  }
  return out;
}

const byGroupThenName = (stage) => {
  const order = PRIORITY[stage] ?? [];
  const rank = (g) => { const i = order.indexOf(g); return i === -1 ? order.length : i; };
  return (a, b) => rank(a.group) - rank(b.group)
    || a.name.toLowerCase().localeCompare(b.name.toLowerCase())
    || a.id.localeCompare(b.id);
};

/** County rule: a county keeps its own programs plus statewide and national ones. Unknown or "elsewhere" keeps only the wide ones. */
export function inCounty(r, county) {
  if (r.counties.some((c) => WIDE.includes(c))) return true;
  return COUNTIES.includes(county) && r.counties.includes(county);
}

export const fitsStage = (r, stage) => !STAGE_IDS.includes(stage) || r.stages == null || r.stages.includes(stage);

/**
 * The list on /resources: apply the three filters (each may be absent), then order by the stage's priority.
 * With no stage the order is group order help, grant, pitch, loan, other, then name.
 */
export function filterList(resources, { county, type, stage } = {}) {
  const wantCounty = COUNTIES.includes(county);
  const wantType = TYPE_GROUPS.includes(type);
  const wantStage = STAGE_IDS.includes(stage);
  const kept = resources.filter((r) => (!wantCounty || inCounty(r, county)) && (!wantType || r.group === type) && (!wantStage || fitsStage(r, stage)));
  return kept.sort(byGroupThenName(wantStage ? stage : null) );
}

/** Up to `limit` programs for her stage and county. Deterministic; reads nothing else about her. */
export function match(resources, stageId, countyId, limit = 3) {
  const county = COUNTIES.includes(countyId) ? countyId : 'elsewhere';
  return resources
    .filter((r) => inCounty(r, county) && fitsStage(r, stageId))
    .sort(byGroupThenName(stageId))
    .slice(0, limit);
}

/** Free-advising programs open to the county (the AC-MATCH-4 fallback). */
export function adviceFallback(resources, countyId, limit = 3) {
  const county = COUNTIES.includes(countyId) ? countyId : 'elsewhere';
  return resources.filter((r) => r.group === 'help' && inCounty(r, county)).sort(byGroupThenName(null)).slice(0, limit);
}

/**
 * Which filter controls should show (AC-RES-3.8). Fewer than 8 live records: none. Otherwise a control shows only
 * if choosing one of its options gives a non-empty list that is smaller than the whole list.
 */
export function filterVisibility(resources, min = MIN_RECORDS_FOR_FILTERS) {
  const none = { county: false, type: false, stage: false };
  if (resources.length < min) return none;
  const total = resources.length;
  const helps = (key, options) => options.some((o) => { const n = filterList(resources, { [key]: o }).length; return n > 0 && n < total; });
  return {
    county: helps('county', COUNTIES),
    type: helps('type', TYPE_GROUPS),
    stage: helps('stage', STAGE_IDS),
  };
}

/** Type groups present in the data, in display order. */
export const presentGroups = (resources) => TYPE_GROUPS.filter((g) => resources.some((r) => r.group === g));

/**
 * Read the query string. Values come from fixed lists only; anything else is ignored and never echoed.
 * `type` also accepts a file type (for example "program"), which maps to its group.
 */
export function parseQuery(search) {
  let params;
  try { params = new URLSearchParams(typeof search === 'string' ? search : ''); } catch { params = new URLSearchParams(); }
  const one = (k) => { const v = params.get(k); return typeof v === 'string' ? v : ''; };
  const county = COUNTIES.includes(one('county')) ? one('county') : '';
  const stage = STAGE_IDS.includes(one('stage')) ? one('stage') : '';
  const t = one('type');
  const type = TYPE_GROUPS.includes(t) ? t : (own(GROUP_OF, t) ? GROUP_OF[t] : '');
  return { county, type, stage };
}

/** Build a query string from known values only (no other key, nothing she typed). Empty when nothing is set. */
export function buildQuery({ county, type, stage } = {}) {
  const p = new URLSearchParams();
  if (COUNTIES.includes(county)) p.set('county', county);
  if (TYPE_GROUPS.includes(type)) p.set('type', type);
  if (STAGE_IDS.includes(stage)) p.set('stage', stage);
  const s = p.toString();
  return s ? `?${s}` : '';
}

/** Days between a verified date and `today`. */
export function daysSince(iso, today = new Date()) {
  return Math.floor((today.getTime() - new Date(`${iso}T00:00:00Z`).getTime()) / 86_400_000);
}
/** Stale: checked more than 60 days ago, or past the record's own reverify_by date. */
export const isStale = (r, today = new Date(), days = STALE_DAYS) =>
  daysSince(r.verified, today) > days || Boolean(r.reverifyBy && daysSince(r.reverifyBy, today) > 0);

/** Does at least one live free-advising or program record exist? (HelpLine branch.) */
export const hasAdvising = (resources) => resources.some((r) => r.group === 'help');

/**
 * What a Scorecard county choice means. `api` is the Function value (miami-dade, broward, palm-beach, elsewhere, or null
 * for "I'd rather not say"); `match` feeds match(); `link` is the county for /resources (only the three real counties).
 */
export function countyChoice(choice) {
  if (COUNTIES.includes(choice)) return { api: choice, match: choice, link: choice };
  if (choice === 'other') return { api: 'elsewhere', match: 'elsewhere', link: '' };
  return { api: null, match: 'elsewhere', link: '' };
}

/** The Results primary button target: stage always, county only when it is one of the three. */
export const resultsLink = (stage, county) => `/resources${buildQuery({ stage, county })}`;

/**
 * Chips that describe tags on the program (never her eligibility). Returns {stage, county, coverage}:
 * stage is true when the record fits the stage; county is the county id when the record is tagged for it;
 * coverage is 'statewide' or 'national' when it is open everywhere.
 */
export function fitTags(r, stage, county) {
  const wide = r.counties.find((c) => WIDE.includes(c)) ?? null;
  return {
    stage: STAGE_IDS.includes(stage) && fitsStage(r, stage),
    county: COUNTIES.includes(county) && r.counties.includes(county) ? county : null,
    coverage: wide,
  };
}

/** Count and oldest check date, for the landing teaser. Computed from data, never typed. */
export function summary(resources) {
  const dates = resources.map((r) => r.verified).sort();
  return { count: resources.length, oldest: dates[0] ?? null };
}
