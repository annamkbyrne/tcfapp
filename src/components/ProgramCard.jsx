import { useState } from 'react';
import { common, resources as copy, scorecard } from '../lib/copy/index.js';
import { formatVerified } from '../lib/stats.js';
import { useOnline } from './hooks.js';
import { fitTags, isStale } from '../lib/resources/index.js';

const TAG_CLASS = { help: 'tag-mentor', grant: 'tag-grant', loan: 'tag-loan', pitch: 'tag-program', other: '' };
const SHORT = 180; // eligibility text longer than this is shortened, with the full text one tap away

function shorten(text) {
  if (text.length <= SHORT) return text;
  const cut = text.slice(0, SHORT);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 0 ? cut.lastIndexOf(' ') : SHORT)}…`;
}

/**
 * One checked program. Everything on it is plain text from the adapter. The chips describe the program's own tags
 * (stage, county), never her eligibility, and are not buttons. The one action is the official-site link.
 */
export function ProgramCard({ r, stage, county, headingLevel = 3 }) {
  const C = copy.card;
  const [full, setFull] = useState(false);
  const online = useOnline();
  const Heading = `h${headingLevel}`;
  const fit = fitTags(r, stage, county);
  const stageShort = scorecard.stages[stage]?.short;
  const where = fit.county ? common.counties[fit.county] : fit.coverage ? common.counties[fit.coverage] : '';
  const chips = [];
  if (fit.stage && stageShort) chips.push(where ? C.fits(stageShort, where) : C.fitsStage(stageShort));
  else if (where) chips.push(where);
  const long = r.eligibility.length > SHORT;
  const stale = isStale(r);

  return (
    <li className="program-card" data-testid="program-card">
      <div className="resource-tags">
        <span className={`tag ${(Object.hasOwn(TAG_CLASS, r.group) ? TAG_CLASS[r.group] : '')}`.trim()}>{Object.hasOwn(copy.types, r.type) ? copy.types[r.type] : ''}</span>
      </div>
      <p className="resource-funder label">{C.provider(r.org)}</p>
      <Heading className="resource-title">{r.name}</Heading>
      <dl className="resource-facts">
        {r.cost ? <div><dt>{C.costLabel}</dt><dd>{r.cost}</dd></div> : null}
        <div><dt>{C.amountLabel}</dt><dd className="resource-amount">{r.amount ?? C.amountNone}</dd></div>
      </dl>
      <p className="resource-fit">
        <strong>{C.eligibilityLabel}:</strong> {long && !full ? shorten(r.eligibility) : r.eligibility}
        {long ? (
          <>{' '}<button type="button" className="link-button" aria-expanded={full} onClick={() => setFull((f) => !f)}>{full ? C.showLess : C.showFull}</button></>
        ) : null}
      </p>
      {r.feeScreen ? <p className="fine fee-line">{C.noFeeToApply}</p> : null}
      {chips.length ? <ul className="chip-row">{chips.map((t) => <li key={t} className="fit-chip">{t}</li>)}</ul> : null}
      {stale ? <p className="fine stale-note" data-testid="stale-note">{copy.stale.notice(formatVerified(r.verified))}</p> : null}
      <div className="resource-foot">
        <p className="source">
          {C.checked(formatVerified(r.verified))} · {C.checkedByTeam}
        </p>
        <a className="btn btn-outline btn-sm" href={r.url} target="_blank" rel="noopener noreferrer">
          {C.visit(r.org)} <span className="link-note">{C.opensNewTab}</span>
        </a>
        {online ? null : <p className="fine offline-hint">{C.offlineHint}</p>}
      </div>
    </li>
  );
}
