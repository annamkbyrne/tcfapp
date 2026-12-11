import { useState } from 'react';
import { Link } from 'react-router-dom';
import { landing } from '../../lib/copy/index.js';
import { useDemo } from '../../components/DemoDialog.jsx';
import { Arrow } from '../../components/Arrow.jsx';
import { Head, Section } from './Section.jsx';

/** 5. Pricing (Paper). Free and Member in view; Circle sits behind "See all plans". Paid buttons open the message-only dialog. */
export function Pricing() {
  const C = landing.s05Pricing;
  const { openDemo } = useDemo();
  const [annual, setAnnual] = useState(false);
  const [all, setAll] = useState(false);
  const M = C.member;
  return (
    <Section id="pricing" surface="paper" label="5">
      <Head id="pricing" eyebrow={C.eyebrow} title={C.title} accent={C.titleAccent} />
      <p>{C.plansNote}</p>
      <div className="switch" role="group" aria-label={C.switchLabel}>
        <button type="button" className="btn btn-outline" aria-pressed={!annual} onClick={() => setAnnual(false)}>{C.monthly}</button>
        <button type="button" className="btn btn-outline" aria-pressed={annual} onClick={() => setAnnual(true)}>{C.annual}</button>
      </div>
      <div className="plans">
        <article className="plan card-surface" aria-labelledby="plan-free">
          <h3 id="plan-free">{C.free.name}</h3>
          <p className="price"><span className="numeral">{C.free.price}</span></p>
          <p className="secondary">{C.free.tagline}</p>
          <ul className="checklist">{C.free.features.map((t) => <li key={t}>{t}</li>)}</ul>
          <Link to="/scorecard" className="btn btn-dark">{C.free.cta}<Arrow /></Link>
        </article>
        <article className="plan card-surface is-featured" aria-labelledby="plan-member">
          <h3 id="plan-member">{M.name}</h3>
          <p className="price"><span className="numeral">{annual ? M.priceAnnual : M.priceMonthly}</span> <span>{annual ? M.unitAnnual : M.unitMonthly}</span></p>
          <p className="secondary" role="status">{annual ? M.annualNote : M.monthlyNote}</p>
          <p>{M.why}</p>
          <ul className="checklist">{M.features.map((t) => <li key={t}>{t}</li>)}</ul>
          <button type="button" className="btn btn-primary" onClick={() => openDemo()}>{M.cta}<Arrow /></button>
        </article>
        <article id="plan-circle-card" className="plan card-surface" aria-labelledby="plan-circle" hidden={!all}>
            <h3 id="plan-circle">{C.circle.name}</h3>
            <p className="price"><span className="numeral">{C.circle.price}</span> <span>{C.circle.unit}</span></p>
            <p className="secondary">{C.circle.tagline}</p>
            <ul className="checklist">{C.circle.features.map((t) => <li key={t}>{t}</li>)}</ul>
            <button type="button" className="btn btn-dark" onClick={() => openDemo()}>{C.circle.cta}<Arrow /></button>
        </article>
      </div>
      <p><button type="button" className="btn btn-outline" aria-expanded={all} aria-controls="plan-circle-card" onClick={() => setAll((o) => !o)}>{C.seeAllPlans}</button></p>
      <article className="founding card-surface" aria-labelledby="founding-h">
        <h3 id="founding-h">{C.founding.title} <span className="accent">{C.founding.titleAccent}</span></h3>
        <p>{C.founding.body}</p>
        <p>{C.founding.cap}</p>
        <p className="fine secondary">{C.founding.limit}</p>
        <p className="label" id="ninety-h">{C.ninetyDays.label}</p>
        <ul className="checklist" aria-labelledby="ninety-h">{C.ninetyDays.items.map((t) => <li key={t}>{t}</li>)}</ul>
        <p className="fine secondary">{C.ninetyDays.note}</p>
        <button type="button" className="btn btn-primary" onClick={() => openDemo()}>{C.founding.cta}<Arrow /></button>
      </article>
      <p className="fine secondary">{C.trustLine}</p>
    </Section>
  );
}
