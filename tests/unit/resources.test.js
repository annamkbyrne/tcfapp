import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  adapt, cleanRecord, isSafeUrl, match, filterList, filterVisibility, parseQuery, buildQuery, adviceFallback,
  presentGroups, isStale, daysSince, summary, hasAdvising, countyChoice, resultsLink, fitTags, typeGroup, PRIORITY, STAGE_IDS, COUNTIES, TYPE_GROUPS,
} from '../../src/lib/resources/index.js';

const TODAY = new Date('2026-12-11T12:00:00Z');
const base = { status: 'live', org: 'Some Org', eligibility: 'For small business owners.', url: 'https://example.org/p', verified: '2026-12-01', stages: null, fee_screen_result: 'pass', fee_screened: '2026-12-01' };
const rec = (o) => ({ ...base, ...o });
const raw = (...rs) => ({ resources: rs });
const ids = (list) => list.map((r) => r.name);

// The worked examples in docs/plan/v1.1-acceptance.md (AC-MATCH-1). Test fixture only; never bundled.
const FIX = adapt(raw(
  rec({ id: 'rec-a', name: 'Alpha', type: 'program', counties: ['broward'] }),
  rec({ id: 'rec-b', name: 'Bravo', type: 'loan', counties: ['miami-dade'] }),
  rec({ id: 'rec-c', name: 'Charlie', type: 'loan', counties: ['broward'] }),
  rec({ id: 'rec-d', name: 'Delta', type: 'grant', counties: ['national'] }),
  rec({ id: 'rec-e', name: 'Echo', type: 'pitch', counties: ['palm-beach'] }),
  rec({ id: 'rec-f', name: 'Foxtrot', type: 'loan', counties: ['national'], status: 'expired' }),
  rec({ id: 'rec-g', name: 'Golf', type: 'program', counties: ['statewide'] }),
), TODAY);

describe('adapter: schema and security controls (v1.1-notes RJ-1 to RJ-7)', () => {
  const ok = rec({ id: 'good-one', name: 'Good', type: 'advising', counties: ['broward'] });
  const bad = {
    'non-live status': { status: 'drop' },
    'status missing': { status: undefined },
    'id with capitals': { id: 'Bad_ID' },
    'id too short': { id: 'ab' },
    'test- id': { id: 'test-fixture' },
    'http url': { url: 'http://example.org' },
    'javascript url': { url: 'javascript:alert(1)' },
    'data url': { url: 'data:text/html,hi' },
    'IP-literal host': { url: 'https://192.168.0.1/x' },
    'IPv6 host': { url: 'https://[::1]/x' },
    'URL shortener': { url: 'https://bit.ly/abc' },
    'credentials in url': { url: 'https://user:pw@example.org' },
    'relative url': { url: '/internal' },
    'html in name': { name: '<b>Bold</b>' },
    'html in eligibility': { eligibility: 'Click <a href="x">here</a>' },
    'empty eligibility': { eligibility: '' },
    'name over cap': { name: 'x'.repeat(161) },
    'eligibility over cap': { eligibility: 'x'.repeat(601) },
    'future verified date': { verified: '2027-01-01' },
    'impossible date': { verified: '2026-02-31' },
    'bad date format': { verified: '12/01/2026' },
    'unknown county': { counties: ['mars'] },
    'empty counties': { counties: [] },
    'unknown stage': { stages: ['wizard'] },
    'non-string type': { type: 7 },
    'type __proto__': { type: '__proto__' },
    'type constructor': { type: 'constructor' },
    'type toString': { type: 'toString' },
    'type with markup': { type: '<b>x</b>' },
    'very long type': { type: 'x'.repeat(500) },
    'unknown type': { type: 'unknown' },
    'fee screen failed': { fee_screen_result: 'fail' },
    'fee screen not done': { fee_screen_result: 'unscreened' },
    'fee screen result missing': { fee_screen_result: undefined },
    'fee screen text says FAIL and no result': { fee_screen_result: undefined, fee_screen: 'FAIL: $25 fee' },
    'fee screen text says FAIL with a pass result': { fee_screen: 'FAIL: $25 fee' , fee_screen_result: 'FAIL: $25' },
    'fee screened date missing': { fee_screened: undefined },
    'shortener with a trailing dot': { url: 'https://bit.ly./x' },
    'shortener in capitals with a trailing dot': { url: 'https://TINYURL.com./a' },
  };
  for (const [label, patch] of Object.entries(bad)) {
    it(`drops a record with ${label}`, () => {
      expect(adapt(raw({ ...ok, ...patch }), TODAY)).toEqual([]);
      expect(adapt(raw(ok), TODAY)).toHaveLength(1); // the control record passes
    });
  }
  it('keeps the good records when a bad one sits between them, and drops duplicate ids', () => {
    const out = adapt(raw(ok, { ...ok, id: 'bad-one', url: 'http://x.org' }, { ...ok, id: 'good-two', name: 'Two' }, { ...ok, name: 'Dup' }), TODAY);
    expect(out.map((r) => r.id)).toEqual(['good-one', 'good-two']);
  });
  it('survives junk input', () => {
    for (const f of [null, undefined, {}, { resources: 'x' }, { resources: [null, 3, 'a'] }]) expect(adapt(f, TODAY)).toEqual([]);
  });
  it('output has only the fields the UI needs, as plain strings (no stray keys)', () => {
    const [r] = adapt(raw({ ...ok, notes: '<script>', source_quote: 'x', fixes: ['1'], race: 'any' }), TODAY);
    expect(Object.keys(r).sort()).toEqual(['amount', 'cost', 'counties', 'eligibility', 'feeScreen', 'feeScreened', 'group', 'id', 'name', 'org', 'reverifyBy', 'stages', 'type', 'url', 'verified']);
  });
  it('isSafeUrl accepts a normal https link and rejects look-alikes', () => {
    expect(isSafeUrl('https://www.score.org/fl/broward/')).toBe(true);
    for (const u of ['http://a.org', 'ftp://a.org', 'HTTP://a.org', 'https://a.org@evil.org:x', '', null, 42, `https://a.org/${'x'.repeat(300)}`]) expect(isSafeUrl(u)).toBe(false);
  });
  it('rejects shorteners with a trailing dot or capitals', () => {
    for (const u of ['https://bit.ly./x', 'https://TINYURL.com./a', 'https://BIT.LY/x', 'https://sub.t.co./y']) expect(isSafeUrl(u), u).toBe(false);
    expect(isSafeUrl('https://www.score.org./fl/')).toBe(true);
  });
  it('maps file types to the four groups, unknown to other', () => {
    expect(['advising', 'program', 'grant', 'pitch', 'event', 'loan', 'microloan', 'accelerator'].map(typeGroup))
      .toEqual(['help', 'help', 'grant', 'pitch', 'pitch', 'loan', 'loan', 'other']);
  });
});

describe('matcher: AC-MATCH-1 worked examples', () => {
  it('the expired record is never in the data', () => { expect(FIX.map((r) => r.name)).not.toContain('Foxtrot'); });
  it.each([
    ['loan-ready', 'broward', ['Charlie', 'Alpha', 'Golf']],
    ['idea', 'palm-beach', ['Golf', 'Echo', 'Delta']],
    ['scale', 'elsewhere', ['Delta', 'Golf']],
    ['launch', 'miami-dade', ['Golf', 'Delta', 'Bravo']],
    ['launch', undefined, ['Golf', 'Delta']],
    ['launch', 'other', ['Golf', 'Delta']],
    ['launch', 'atlantis', ['Golf', 'Delta']],
  ])('%s in %s gives %j', (stage, county, expected) => {
    expect(ids(match(FIX, stage, county))).toEqual(expected);
  });
  it('limit 1 for funded in broward gives Delta', () => { expect(ids(match(FIX, 'funded', 'broward', 1))).toEqual(['Delta']); });
  it('returns fewer when fewer exist, and [] for nothing', () => {
    expect(match(FIX, 'scale', 'elsewhere')).toHaveLength(2);
    expect(match([], 'idea', 'broward')).toEqual([]);
  });
  it('drops a record whose stages exclude the stage, keeps one with no stages', () => {
    const l = adapt(raw(
      rec({ id: 'only-late', name: 'Late', type: 'loan', counties: ['broward'], stages: ['funded', 'scale'] }),
      rec({ id: 'any-stage', name: 'Any', type: 'loan', counties: ['broward'] }),
    ), TODAY);
    expect(ids(match(l, 'idea', 'broward'))).toEqual(['Any']);
    expect(ids(match(l, 'scale', 'broward'))).toEqual(['Any', 'Late']);
  });
  it('sorts by group priority, then name ignoring case, then id; unknown type last', () => {
    const l = adapt(raw(
      rec({ id: 'zz-1', name: 'same', type: 'program', counties: ['broward'] }),
      rec({ id: 'aa-1', name: 'Same', type: 'program', counties: ['broward'] }),
      rec({ id: 'acc-1', name: 'Accel', type: 'accelerator', counties: ['broward'] }),
      rec({ id: 'beta-1', name: 'beta', type: 'program', counties: ['broward'] }),
    ), TODAY);
    expect(match(l, 'idea', 'broward', 10).map((r) => r.id)).toEqual(['beta-1', 'aa-1', 'zz-1', 'acc-1']);
  });
  it('priority tables are the five stages and the four groups, each once', () => {
    expect(Object.keys(PRIORITY).sort()).toEqual([...STAGE_IDS].sort());
    for (const order of Object.values(PRIORITY)) expect([...order].sort()).toEqual([...TYPE_GROUPS].sort());
  });
  it('is deterministic and ignores everything but stage and county (no race, name, email, fixes)', () => {
    const a = match(FIX, 'loan-ready', 'broward');
    expect(match(FIX, 'loan-ready', 'broward', 3, { race: 'x', name: 'y', email: 'z', fixes: [2] })).toEqual(a);
    expect(match([...FIX].reverse(), 'loan-ready', 'broward')).toEqual(a);
    expect(match.length).toBeLessThanOrEqual(4);
  });
  it('does not rank by fixes: a loan-ready founder with a revenue gap still leads with a loan', () => {
    const l = adapt(raw(
      rec({ id: 'adv-1', name: 'Advice', type: 'advising', counties: ['broward'], fixes: ['5'] }),
      rec({ id: 'loan-1', name: 'Loan', type: 'loan', counties: ['broward'], fixes: ['3'] }),
    ), TODAY);
    expect(match(l, 'loan-ready', 'broward')[0].name).toBe('Loan');
  });
  it('adviceFallback gives free advising open to the county', () => {
    expect(ids(adviceFallback(FIX, 'broward'))).toEqual(['Alpha', 'Golf']);
    expect(ids(adviceFallback(FIX, 'elsewhere'))).toEqual(['Golf']);
  });
});

describe('filters: list, visibility (AC-RES-3.2, 3.3, 3.8)', () => {
  it('county keeps its own plus statewide and national; all shows everything', () => {
    expect(ids(filterList(FIX, { county: 'broward' })).sort()).toEqual(['Alpha', 'Charlie', 'Delta', 'Golf']);
    expect(filterList(FIX, {})).toHaveLength(FIX.length);
  });
  it('type filters by group; stage never hides unless stages excludes it', () => {
    expect(ids(filterList(FIX, { type: 'loan' }))).toEqual(['Bravo', 'Charlie']);
    expect(filterList(FIX, { stage: 'idea' })).toHaveLength(FIX.length);
  });
  it('unknown filter values are ignored', () => {
    expect(filterList(FIX, { county: 'mars', type: 'x', stage: 'y' })).toHaveLength(FIX.length);
  });
  const many = (n, patch = () => ({})) => adapt(raw(...Array.from({ length: n }, (_, i) => rec({ id: `item-${i}`, name: `Item ${i}`, type: 'advising', counties: [...COUNTIES], ...patch(i) }))), TODAY);

  it('fewer than 8 records: no filter shows', () => {
    expect(filterVisibility(many(7, (i) => ({ counties: [COUNTIES[i % 3]], type: ['loan', 'grant', 'advising'][i % 3] })))).toEqual({ county: false, type: false, stage: false });
  });
  it('8 records all alike: still no filter (each would change nothing)', () => {
    expect(filterVisibility(many(8))).toEqual({ county: false, type: false, stage: false });
  });
  it('one record for one county only shows County, and nothing else', () => {
    const l = many(8, (i) => (i === 0 ? { counties: ['broward'] } : {}));
    expect(filterVisibility(l)).toEqual({ county: true, type: false, stage: false });
  });
  it('differing types show Type; a stage-limited record shows Stage', () => {
    expect(filterVisibility(many(8, (i) => ({ type: i === 0 ? 'loan' : 'advising' })))).toMatchObject({ type: true, county: false });
    expect(filterVisibility(many(8, (i) => (i === 0 ? { stages: ['scale'] } : {})))).toMatchObject({ stage: true, county: false });
  });
  it('a filter whose every option gives an empty or full list stays hidden', () => {
    // every record is statewide, so any county gives the full list
    expect(filterVisibility(many(8, () => ({ counties: ['statewide'] }))).county).toBe(false);
  });
  it('only ever reports county, type and stage (no race control exists)', () => {
    expect(Object.keys(filterVisibility(many(8))).sort()).toEqual(['county', 'stage', 'type']);
  });
  it('presentGroups lists the groups in the data in display order', () => {
    expect(presentGroups(FIX)).toEqual(['help', 'grant', 'pitch', 'loan']);
  });
});

describe('query string: fixed lists only (AC-RES-3.4, 3.9)', () => {
  it('reads valid values', () => {
    expect(parseQuery('?county=broward&stage=loan-ready&type=loan')).toEqual({ county: 'broward', stage: 'loan-ready', type: 'loan' });
  });
  it('maps a file type to its group (the help link uses type=program)', () => {
    expect(parseQuery('?type=program').type).toBe('help');
    expect(parseQuery('?type=microloan').type).toBe('loan');
  });
  it('ignores unknown, hostile and repeated values and never returns them', () => {
    const q = parseQuery('?county=<script>alert(1)</script>&stage=%00&type=race&x=1&county=broward');
    expect(q).toEqual({ county: '', stage: '', type: '' });
    expect(JSON.stringify(q)).not.toMatch(/script|race/);
    expect(parseQuery('?county=Broward')).toEqual({ county: '', stage: '', type: '' }); // exact match only
    expect(parseQuery('?county=elsewhere').county).toBe(''); // "somewhere else" is no county filter
  });
  it('own keys only: prototype names never become a filter value', () => {
    for (const t of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf']) {
      const q = parseQuery(`?type=${t}`);
      expect(q, t).toEqual({ county: '', type: '', stage: '' });
      for (const v of Object.values(q)) expect(typeof v).toBe('string');
    }
  });
  it('typeGroup uses own keys too', () => {
    for (const t of ['__proto__', 'constructor', 'toString', 7, null, undefined]) expect(typeGroup(t)).toBe('other');
  });
  it('survives junk', () => {
    for (const s of [undefined, null, 42, '', '?', '%', '?=&&=']) expect(parseQuery(s)).toEqual({ county: '', stage: '', type: '' });
  });
  it('builds only the three known keys, from known values, and round-trips', () => {
    expect(buildQuery({ county: 'broward', stage: 'idea', type: 'grant' })).toBe('?county=broward&type=grant&stage=idea');
    expect(buildQuery({ county: 'mars', name: 'Maya', email: 'a@b.co', race: 'x' })).toBe('');
    const f = { county: 'palm-beach', type: 'help', stage: 'scale' };
    expect(parseQuery(buildQuery(f))).toEqual(f);
  });
});

describe('fee screen and reverify_by (the fields the card and freshness read)', () => {
  const ok = rec({ id: 'fee-one', name: 'Fee', type: 'advising', counties: ['broward'] });
  const one = (o) => adapt(raw({ ...ok, ...o }), TODAY)[0];
  it('passes fee_screen, fee_screened and reverify_by through as plain values', () => {
    const r = one({ fee_screen: 'no application fee stated; official site', fee_screened: '2026-12-01', reverify_by: '2027-01-30' });
    expect([r.feeScreen, r.feeScreened, r.reverifyBy]).toEqual(['no application fee stated; official site', '2026-12-01', '2027-01-30']);
  });
  it('the note and reverify_by are null when the file has none (the pass result and date are required)', () => {
    const r = one({});
    expect([r.feeScreen, r.feeScreened, r.reverifyBy]).toEqual([null, '2026-12-01', null]);
  });
  it('keeps a record with a pass result', () => {
    expect(one({ fee_screen_result: 'pass' })).toBeTruthy();
  });
  it('drops a record with markup in the note, a bad date or a future screen date', () => {
    for (const patch of [{ fee_screen: 'no fee <b>' }, { fee_screen: 'x'.repeat(401) },
      { fee_screened: '2027-01-01' }, { fee_screened: 'soon' }, { fee_screened: null }, { reverify_by: '2027-13-40' }, { reverify_by: 20270101 }]) {
      expect(adapt(raw({ ...ok, ...patch }), TODAY), JSON.stringify(patch)).toEqual([]);
    }
  });
  it('a live record past reverify_by is stale even when it was checked recently', () => {
    const r = one({ verified: '2026-12-01', reverify_by: '2026-12-10' });
    expect(isStale(r, TODAY)).toBe(true);
    expect(isStale(one({ verified: '2026-12-01', reverify_by: '2026-12-11' }), TODAY)).toBe(false);
    expect(isStale(one({ verified: '2026-12-01', reverify_by: '2027-02-01' }), TODAY)).toBe(false);
  });
});

describe('Scorecard hand-off helpers', () => {
  it('hasAdvising is true only when a free-advising or program record exists', () => {
    expect(hasAdvising(FIX)).toBe(true);
    expect(hasAdvising(FIX.filter((r) => r.group !== 'help'))).toBe(false);
    expect(hasAdvising([])).toBe(false);
  });
  it('maps the county step: three counties, "somewhere else" is elsewhere, "rather not say" sends nothing', () => {
    expect(countyChoice('broward')).toEqual({ api: 'broward', match: 'broward', link: 'broward' });
    expect(countyChoice('other')).toEqual({ api: 'elsewhere', match: 'elsewhere', link: '' });
    expect(countyChoice('rather-not')).toEqual({ api: null, match: 'elsewhere', link: '' });
    expect(countyChoice('<script>')).toEqual({ api: null, match: 'elsewhere', link: '' });
  });
  it('the results link carries the stage, and the county only when it is one of the three', () => {
    expect(resultsLink('launch', 'broward')).toBe('/resources?county=broward&stage=launch');
    expect(resultsLink('scale', '')).toBe('/resources?stage=scale');
    expect(resultsLink('nope', 'mars')).toBe('/resources');
  });
  it('fit chips read the program tags only', () => {
    const [a] = FIX.filter((r) => r.id === 'rec-a');
    expect(fitTags(a, 'idea', 'broward')).toEqual({ stage: true, county: 'broward', coverage: null });
    expect(fitTags(a, 'idea', 'miami-dade').county).toBe(null);
    const [d] = FIX.filter((r) => r.id === 'rec-d');
    expect(fitTags(d, 'launch', 'broward')).toEqual({ stage: true, county: null, coverage: 'national' });
  });
});

describe('freshness and summary', () => {
  it('flags records checked more than 60 days ago, with an injectable clock', () => {
    const r = { verified: '2026-10-12' };
    expect(daysSince('2026-10-12', TODAY)).toBe(60);
    expect(isStale(r, TODAY)).toBe(false);
    expect(isStale({ verified: '2026-10-11' }, TODAY)).toBe(true);
  });
  it('summary gives the count and the oldest check date', () => {
    expect(summary(FIX)).toEqual({ count: FIX.length, oldest: '2026-12-01' });
    expect(summary([])).toEqual({ count: 0, oldest: null });
  });
});

// The real file: the build-time screening invariants that fit the file's fields (AC-RES-6).
describe('content/resources.json (the real file)', () => {
  const file = JSON.parse(readFileSync(new URL('../../content/resources.json', import.meta.url), 'utf8'));
  const live = file.resources.filter((r) => r.status === 'live');
  const all = adapt(file, new Date());
  it('has live records, and every one passes the schema (none silently dropped)', () => {
    expect(live.length).toBeGreaterThan(0);
    expect(all.map((r) => r.id).sort()).toEqual(live.map((r) => r.id).sort());
  });
  it('is https only, on a clean host, with a verified date', () => {
    for (const r of all) { expect(r.url.startsWith('https://')).toBe(true); expect(isSafeUrl(r.url)).toBe(true); expect(r.verified).toMatch(/^\d{4}-\d{2}-\d{2}$/); }
  });
  it('every live record has passed the fee screen (result "pass") with a screen date and a non-empty verifier', () => {
    for (const r of live) {
      expect(r.id.startsWith('test-')).toBe(false);
      expect(JSON.stringify(r)).not.toMatch(/SAMPLE/);
      expect(r.fee_screen_result, r.id).toBe('pass');
      expect(r.fee_screened, r.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(typeof r.verifier === 'string' && r.verifier.trim().length > 0, r.id).toBe(true);
    }
  });
  it('no live eligibility or name uses a race-screen keyword or a scam phrase', () => {
    // The file's own agreed keyword list, whole words, case-insensitive. A hit goes to product-lead (see race_screen_note).
    const words = file.race_screen_keywords;
    expect(Array.isArray(words) && words.length > 10).toBe(true);
    const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const race = new RegExp(`(?<![\\p{L}\\p{N}])(${words.map(esc).join('|')})(?![\\p{L}\\p{N}])`, 'iu');
    const scam = /\bguaranteed\b|free money|instant approval|no credit check/i;
    for (const r of live) {
      expect(`${r.name} ${r.eligibility}`).not.toMatch(race);
      expect(r.eligibility).not.toMatch(scam);
    }
  });
  it('no live record claims the SBA gives start-up grants', () => {
    for (const r of live) expect(`${r.name} ${r.eligibility}`).not.toMatch(/sba[^.]*start-?up grants?/i);
  });
  it('a loan-ready founder in each county leads with a loan when one exists for that county', () => {
    for (const county of COUNTIES) {
      const hasLoan = all.some((r) => r.group === 'loan' && r.counties.some((c) => c === county || c === 'national' || c === 'statewide') && (!r.stages || r.stages.includes('loan-ready')));
      const first = match(all, 'loan-ready', county)[0];
      if (hasLoan) expect(first.group).toBe('loan');
    }
  });
  it('every stage in each of the three counties gives at least one program', () => {
    for (const stage of STAGE_IDS) for (const county of COUNTIES) {
      expect(match(all, stage, county).length, `${stage} / ${county}`).toBeGreaterThan(0);
    }
  });
  it('"Somewhere else" never throws and only ever returns statewide or national programs', () => {
    // Known data gap (reported to content-curator): the file has no statewide or national program for the idea stage,
    // so idea + elsewhere is empty today and the UI must use the AC-MATCH-4 message.
    for (const stage of STAGE_IDS) for (const r of match(all, stage, 'elsewhere')) expect(r.counties.some((c) => c === 'national' || c === 'statewide')).toBe(true);
  });
  it('filter visibility is computed from the real data and is stable', () => {
    const v = filterVisibility(all);
    expect(filterVisibility(all)).toEqual(v);
    if (all.length < 8) expect(Object.values(v)).toEqual([false, false, false]);
  });
});
