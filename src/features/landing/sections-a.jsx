import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { common, landing } from '../../lib/copy/index.js';
import { DEMO_MODE } from '../../lib/demo.js';
import { getStat } from '../../lib/stats.js';
import { Arrow } from '../../components/Arrow.jsx';
import { StatFigure } from '../../components/StatFigure.jsx';
import { SampleLabel } from '../../components/SampleLabel.jsx';
import { useDemo } from '../../components/DemoDialog.jsx';
import { useReducedMotion } from '../../components/hooks.js';
import { Head, Section } from './Section.jsx';
import { goJoin, isEmail, jumpTo } from './nav.js';

/** Section 2. Hero (Cocoa). A valid email goes to /scorecard in router state only (memory, never stored or sent). */
export function Hero() {
  const C = landing.s02Hero;
  const nav = useNavigate();
  const field = useRef(null);
  const [err, setErr] = useState('');
  const submit = (e) => {
    e.preventDefault();
    const v = field.current.value.trim();
    if (!isEmail(v)) { setErr(common.errors.emailField); field.current.focus(); return; }
    setErr('');
    nav('/scorecard', { state: { email: v } });
  };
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
        <form id="hero-form" className="hero-form" noValidate onSubmit={submit}>
          <div className="field">
            <label className="label" htmlFor="hero-email">{C.emailLabel}</label>
            <input ref={field} id="hero-email" className="input" type="email" inputMode="email" autoComplete="email" placeholder={C.emailPlaceholder}
              aria-invalid={err ? 'true' : undefined} aria-describedby={err ? 'hero-err' : undefined} />
            {err ? <p id="hero-err" className="field-error"><span aria-hidden="true">!</span> {err}</p> : null}
          </div>
          <button type="submit" className="btn btn-primary">{C.cta}<Arrow /></button>
        </form>
        <p className="label hero-micro">{C.microcopy}</p>
      </div>
    </section>
  );
}

/** Section 3. At a glance (Blush). The count and the date are SAMPLE and only show in demo mode. */
export function AtAGlance() {
  const C = landing.s03AtAGlance;
  const { openDemo } = useDemo();
  return (
    <Section id="at-a-glance" surface="blush" label="3">
      <h2 id="at-a-glance-h" className="sr-only">{C.sectionLabel}</h2>
      <div className="glance">
        {DEMO_MODE ? (
          <>
            <div className="glance-panel">
              <p className="label">{C.opportunities.eyebrow}</p>
              <p className="glance-count"><span className="numeral">{C.opportunities.count}</span> <span>{C.opportunities.label} <span className="accent">{C.opportunities.labelAccent}</span></span></p>
              <p className="source">{C.opportunities.sampleNote}</p>
            </div>
            <div className="glance-panel">
              <p className="label">{C.clinic.eyebrow}</p>
              <p className="glance-when">{C.clinic.when}</p>
              <p className="source">{C.clinic.sampleNote}</p>
              <p>{C.clinic.body}</p>
              <button type="button" className="btn btn-outline" onClick={() => openDemo('generic')}>{C.clinic.cta}<Arrow /></button>
            </div>
          </>
        ) : null}
        <div className="glance-panel glance-actions">
          <p className="label">{C.scorecard.eyebrow}</p>
          <Link to="/scorecard" className="btn btn-dark">{C.scorecard.primary}<Arrow /></Link>
          <a className="btn btn-outline" href="#how-it-works" onClick={(e) => { e.preventDefault(); jumpTo('how-it-works'); }}>{C.scorecard.secondary}<Arrow down /></a>
        </div>
      </div>
    </Section>
  );
}

/** Section 4. Ticker (Forest). Duplicate text is aria-hidden; the list is read once. Pause control; static under reduced motion. */
export function Ticker() {
  const C = landing.s04Ticker;
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  return (
    <section id="ticker" className="ticker surface-forest" aria-label={C.label}>
      <ul className="sr-only">{C.items.map((t) => <li key={t}>{t}</li>)}</ul>
      {reduced ? (
        <ul className="ticker-static" aria-hidden="true">{C.items.map((t) => <li key={t}>{t}</li>)}</ul>
      ) : (
        <div className="ticker-row">
          <button type="button" className="btn btn-outline ticker-pause" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
            {paused ? C.play : C.pause}
          </button>
          <div className="ticker-window" aria-hidden="true">
            <div className={`ticker-track${paused ? ' is-paused' : ''}`}>
              {[0, 1].map((n) => (
                <ul key={n} className="ticker-list">{C.items.map((t) => <li key={t}>{t}</li>)}</ul>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/** Section 5. Sound familiar? (Ink). */
export function SoundFamiliar() {
  const C = landing.s05SoundFamiliar;
  const [open, setOpen] = useState(false);
  const stats = C.statIds.map(getStat).filter(Boolean);
  return (
    <Section id="sound-familiar" surface="ink" label="5">
      <div className="split">
        <div>
          <p className="label">{C.eyebrow}</p>
          <h2 id="sound-familiar-h">{C.title}</h2>
          <p>{C.body}</p>
          <button type="button" className="btn btn-primary" aria-expanded={open} aria-controls="monday-card" onClick={() => setOpen((o) => !o)}>{C.toggleOff}</button>
        </div>
        <div>
          <ul className="pile" aria-hidden="true">{C.pile.map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="source">{C.pileLabel}</p>
        </div>
      </div>
      <div id="monday-card" className="monday-card surface-paper" hidden={!open} role="region" aria-label={C.toggleRegionLabel}>
        <p><SampleLabel always>{C.matchesCard.sample}</SampleLabel></p>
        <h3>{C.matchesCard.title}</h3>
        <ul>{C.matchesCard.items.map((t) => <li key={t}>{t}</li>)}</ul>
        <p>{C.matchesCard.nextStep}</p>
        <p className="source">{C.matchesCard.meta}</p>
      </div>
      {stats.length ? <div className="stats">{stats.map((s) => <StatFigure key={s.id} stat={s} />)}</div> : null}
    </Section>
  );
}

/** Section 6. How it works (Paper). */
export function HowItWorks() {
  const C = landing.s06HowItWorks;
  return (
    <Section id="how-it-works" surface="paper" label="6">
      <Head id="how-it-works" eyebrow={C.eyebrow} title={C.title} accent={C.titleAccent} />
      <p>{C.body}</p>
      <ol className="steps">
        {C.steps.map((s) => (
          <li key={s.number}>
            <span className="numeral step-num" aria-hidden="true">{s.number}</span>
            <h3>{s.title} <span className="accent">{s.titleAccent}</span></h3>
            <p>{s.body}</p>
            <p className="source">{s.meta}</p>
          </li>
        ))}
      </ol>
      <p>{C.aiLine}</p>
      <button type="button" className="btn btn-primary" onClick={goJoin}>{C.cta}<Arrow /></button>
    </Section>
  );
}

/** Section 7. Scorecard band (Terracotta, white text). */
export function ScorecardBand() {
  const C = landing.s07ScorecardBand;
  return (
    <Section id="scorecard-band" surface="terracotta" label="7">
      <Head id="scorecard-band" eyebrow={C.eyebrow} title={C.title} accent={C.titleAccent} />
      <p>{C.body}</p>
      <Link to="/scorecard" className="btn btn-light">{C.cta}<Arrow /></Link>
      <p className="fine">{C.note}</p>
    </Section>
  );
}

/** Section 8. Which one are you? (Paper). */
export function WhichOne() {
  const C = landing.s08WhichOne;
  const { openDemo } = useDemo();
  const card = (k, cls, action) => (
    <article className={`choice ${cls}`} aria-labelledby={`choice-${k}`}>
      <p className="label">{C[k].label}</p>
      <h3 id={`choice-${k}`}>{C[k].title} <span className="accent">{C[k].titleAccent}</span></h3>
      <p>{C[k].body}</p>
      {action}
    </article>
  );
  return (
    <Section id="which-one" surface="paper" label="8">
      <Head id="which-one" eyebrow={C.eyebrow} title={C.title} accent={C.titleAccent} />
      <div className="choices">
        {card('builder', 'surface-paper choice-builder', <button type="button" className="btn btn-primary" onClick={goJoin}>{C.builder.cta}<Arrow /></button>)}
        {card('giver', 'surface-bone', <button type="button" className="btn btn-dark" onClick={() => openDemo('generic')}>{C.giver.cta}<Arrow /></button>)}
        {card('sponsor', 'surface-ink', <button type="button" className="btn btn-light" onClick={() => jumpTo('partners-investors')}>{C.sponsor.cta}<Arrow /></button>)}
      </div>
    </Section>
  );
}
