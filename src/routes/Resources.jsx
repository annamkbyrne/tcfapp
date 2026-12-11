import { Link, useSearchParams } from 'react-router-dom';
import { common, resources as copy, scorecard } from '../lib/copy/index.js';
import { RESOURCES } from '../lib/resources/data.js';
import {
  COUNTIES, STAGE_IDS, adviceFallback, buildQuery, filterList, filterVisibility, parseQuery, presentGroups, summary,
} from '../lib/resources/index.js';
import { formatVerified, isHttps } from '../lib/stats.js';
import { useOnline } from '../components/hooks.js';
import { usePage } from '../components/usePage.js';
import { ProgramCard } from '../components/ProgramCard.jsx';
import '../features/resources/resources.css';

/** One native select with its label above (a .field). */
function Pick({ id, label, all, value, options, onChange }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{all}</option>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </div>
  );
}

/** /resources: the programs we've checked. Filters, cards, the never-pay note and how we check. Nothing is stored. */
export default function Resources() {
  usePage(common.titles.resources);
  const [params, setParams] = useSearchParams();
  const online = useOnline();
  // The URL is the one place filter choices live. Values come from fixed lists only (parseQuery).
  const f = parseQuery(params.toString());
  const set = (key) => (value) => setParams(buildQuery({ ...f, [key]: value }).slice(1), { replace: true });
  const show = filterVisibility(RESOURCES);
  const list = filterList(RESOURCES, f);
  const active = Boolean(f.county || f.stage || f.type);
  const { count, oldest } = summary(RESOURCES);
  const fallback = list.length === 0 ? adviceFallback(RESOURCES, f.county || 'elsewhere') : [];
  const stageName = f.stage ? scorecard.stages[f.stage].short : '';
  const countyName = f.county ? common.counties[f.county] : '';
  const showing = stageName && countyName ? copy.page.showing(stageName, countyName) : stageName ? copy.page.showingStage(stageName) : countyName ? copy.page.showingCounty(countyName) : '';
  const reset = () => setParams('', { replace: true });
  const P = copy.page;

  return (
    <main id="main" tabIndex={-1} className="resources-page">
      <section className="section surface-paper">
        <div className="container">
          <h1>{P.title}</h1>
          <p className="lead">{P.intro} {P.introSecond}</p>
          {count > 0 && oldest ? <p className="source summary-line">{P.summary(count, formatVerified(oldest))}</p> : null}
          <p className="disclaimer">{P.disclaimer}</p>
          {online ? null : <p className="notice" role="status">{copy.offline.banner}</p>}
        </div>
      </section>

      <section className="section surface-bone" aria-label={copy.filters.legend}>
        <div className="container">
          {show.county || show.type || show.stage ? (
            <div className="filter-bar" role="group" aria-label={copy.filters.legend}>
              {show.stage ? <Pick id="f-stage" label={copy.filters.stage} all={copy.filters.allStages} value={f.stage} onChange={set('stage')}
                options={STAGE_IDS.map((id) => [id, scorecard.stages[id].label])} /> : null}
              {show.county ? <Pick id="f-county" label={copy.filters.county} all={copy.filters.allCounties} value={f.county} onChange={set('county')}
                options={COUNTIES.map((id) => [id, common.counties[id]])} /> : null}
              {show.type ? <Pick id="f-type" label={copy.filters.type} all={copy.filters.allTypes} value={f.type} onChange={set('type')}
                options={presentGroups(RESOURCES).map((g) => [g, copy.typeGroups[g]])} /> : null}
            </div>
          ) : null}
          <div className="filter-summary">
            <p className="result-count" role="status" data-testid="result-count">{list.length ? copy.count.live(list.length) : copy.count.liveZero}</p>
            {active ? <button type="button" className="btn btn-outline btn-sm" onClick={reset}>{copy.filters.reset}</button> : null}
          </div>
          {showing ? <p className="secondary">{showing}</p> : null}

          {list.length ? (
            <ul className="program-list">
              {list.map((r) => <ProgramCard key={r.id} r={r} stage={f.stage} county={f.county} headingLevel={2} />)}
            </ul>
          ) : (
            <>
              <div className="empty-state">
                <h2>{copy.empty.title}</h2>
                <p>{copy.empty.body}</p>
                <button type="button" className="btn btn-primary" onClick={reset}>{copy.empty.reset}</button>
              </div>
              {fallback.length ? (
                <>
                  <h2 className="fallback-title">{copy.empty.openToAny}</h2>
                  <ul className="program-list">
                    {fallback.map((r) => <ProgramCard key={r.id} r={r} stage="" county={f.county} headingLevel={3} />)}
                  </ul>
                </>
              ) : null}
            </>
          )}
        </div>
      </section>

      <section className="section surface-paper" aria-labelledby="never-pay-h">
        <div className="container trust-grid">
          <div className="card-surface">
            <h2 id="never-pay-h">{copy.neverPay.title}</h2>
            <p>{copy.neverPay.body}</p>
            <p>{copy.neverPay.sbaNote}</p>
            {isHttps(copy.neverPay.linkHref) ? (
              <p><a href={copy.neverPay.linkHref} target="_blank" rel="noopener noreferrer">
                {copy.neverPay.linkLabel} <span className="link-note">{copy.card.opensNewTab}</span>
              </a></p>
            ) : null}
          </div>
          <details className="how-we-check card-surface">
            <summary>{copy.howWeCheck.summary}</summary>
            <ul className="checklist">{copy.howWeCheck.items.map((t) => <li key={t}>{t}</li>)}</ul>
          </details>
        </div>
        <div className="container">
          <p className="take-scorecard">{P.takeScorecard} <Link to="/scorecard">{P.takeScorecardLink}</Link></p>
        </div>
      </section>
    </main>
  );
}
