import { Link } from 'react-router-dom';
import { landing } from '../../lib/copy/index.js';
import { getStat, formatVerified } from '../../lib/stats.js';
import { RESOURCES } from '../../lib/resources/data.js';
import { summary } from '../../lib/resources/index.js';
import { Arrow } from '../../components/Arrow.jsx';
import { StatFigure } from '../../components/StatFigure.jsx';
import { Head, Section } from './Section.jsx';

/** 1. Hero (Cocoa). One primary button, one text link, the proof strip. No form, no email field. */
export function Hero() {
  const C = landing.s01Hero;
  const stats = C.statIds.map(getStat).filter(Boolean);
  return (
    <section id="hero" className="section hero surface-cocoa" aria-labelledby="hero-h">
      <div className="container">
        <ul className="hero-strip label">
          <li>{C.strip.audience}</li><li>{C.strip.counties}</li><li>{C.strip.price}</li>
        </ul>
        <p className="wordmark hero-mark" aria-hidden="true">{C.wordmark}</p>
        <p className="label hero-sub" aria-hidden="true">{C.wordmarkSub}</p>
        <h1 id="hero-h">{C.headline} <span className="accent">{C.headlineAccent}</span></h1>
        <p className="lead">{C.body}</p>
        <div id="hero-actions" className="hero-actions">
          <Link to="/scorecard" className="btn btn-primary">{C.ctaPrimary}<Arrow /></Link>
          <Link to="/resources" className="hero-link">{C.resourcesLink}</Link>
        </div>
        <p className="label hero-micro">{C.microcopy}</p>
        <div className="proof" role="group" aria-label={C.proofLabel}>
          <p className="proof-pain"><strong>{C.pain}</strong> {C.painBody}</p>
          {stats.length ? <div className="stats">{stats.map((s) => <StatFigure key={s.id} stat={s} />)}</div> : null}
        </div>
      </div>
    </section>
  );
}

/** 2. How it works (Paper). Three steps; only step 1 has a button. */
export function HowItWorks() {
  const C = landing.s02HowItWorks;
  return (
    <Section id="how-it-works" surface="paper" label="2">
      <Head id="how-it-works" eyebrow={C.eyebrow} title={C.title} accent={C.titleAccent} />
      <p>{C.body}</p>
      <ol className="steps">
        {C.steps.map((s) => (
          <li key={s.number}>
            <span className="numeral step-num" aria-hidden="true">{s.number}</span>
            <h3>{s.title} <span className="accent">{s.titleAccent}</span></h3>
            <p>{s.body}</p>
            <p className="source">{s.meta}</p>
            {s.cta ? <Link to="/scorecard" className="btn btn-primary">{s.cta}<Arrow /></Link> : null}
          </li>
        ))}
      </ol>
      <p>{C.checkLine}</p>
    </Section>
  );
}

/** 3. Verified programs (Bone). The count and the oldest date are computed from the data, never typed. */
export function VerifiedPrograms() {
  const C = landing.s03VerifiedPrograms;
  const { count, oldest } = summary(RESOURCES);
  return (
    <Section id="programs" surface="bone" label="3">
      <Head id="programs" eyebrow={C.eyebrow} title={C.title} accent={C.titleAccent} />
      {count > 0 && oldest ? <p className="lead">{C.summary(count, formatVerified(oldest))}</p> : null}
      <p>{C.note}</p>
      <p className="label" id="programs-county">{C.countyLabel}</p>
      <ul className="plain-list county-links" aria-labelledby="programs-county">
        {Object.entries(C.counties).map(([id, text]) => (
          <li key={id}><Link className="btn btn-outline" to={`/resources?county=${id}`}>{text}</Link></li>
        ))}
      </ul>
      <p><Link className="btn btn-dark" to="/resources">{C.allLink}<Arrow /></Link></p>
    </Section>
  );
}
