import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { landing } from '../../lib/copy/index.js';
import { GRANT_ADDON_FEE, LIMITS, clamp, compare, money } from '../../lib/calculator.js';
import { Arrow } from '../../components/Arrow.jsx';
import { useDemo } from '../../components/DemoDialog.jsx';
import { Head, Section } from './Section.jsx';

/** Section 14. Pricing (Paper). Every plan button opens the shared demo dialog. Nothing is stored. */
export function Pricing() {
  const C = landing.s14Pricing;
  const { openDemo } = useDemo();
  const [annual, setAnnual] = useState(false);
  const [said, setSaid] = useState('');
  const pick = (a) => {
    setAnnual(a);
    setSaid(a ? `${C.annual}: ${C.member.name} ${C.member.priceAnnual} ${C.member.unitAnnual}` : `${C.monthly}: ${C.member.name} ${C.member.priceMonthly} ${C.member.unitMonthly}`);
  };
  const reserve = () => openDemo('reserve');
  return (
    <Section id="pricing" surface="paper" label="14">
      <Head id="pricing" eyebrow={C.eyebrow} title={C.title} accent={C.titleAccent} />
      <div className="switch" role="group" aria-label={C.switchLabel}>
        <button type="button" className="btn btn-outline" aria-pressed={!annual} onClick={() => pick(false)}>{C.monthly}</button>
        <button type="button" className="btn btn-outline" aria-pressed={annual} onClick={() => pick(true)}>{C.annual}</button>
      </div>
      <p className="sr-only" role="status" aria-live="polite">{said}</p>
      <p className="source">{C.trustLine}</p>

      <div className="founding surface-bone">
        <h3>{C.founding.title} <span className="accent">{C.founding.titleAccent}</span></h3>
        <p>{C.founding.body}</p>
        <p className="source">{C.founding.limit}</p>
        <p className="label">{C.ninetyDays.label}</p>
        <ul className="checklist">{C.ninetyDays.items.map((t) => <li key={t}>{t}</li>)}</ul>
        <p className="source">{C.ninetyDays.note}</p>
        <button type="button" className="btn btn-outline" onClick={reserve}>{C.founding.cta}<Arrow /></button>
      </div>

      <div className="plans">
        <article className="plan surface-bone" aria-labelledby="plan-free">
          <h3 id="plan-free">{C.free.name}</h3>
          <p className="price"><span className="numeral">{C.free.price}</span></p>
          <p>{C.free.tagline}</p>
          <ul className="checklist">{C.free.features.map((t) => <li key={t}>{t}</li>)}</ul>
          <button type="button" className="btn btn-outline" onClick={reserve}>{C.free.cta}</button>
        </article>
        <article className="plan surface-forest" aria-labelledby="plan-member">
          <h3 id="plan-member">{C.member.name}</h3>
          <p className="price">
            <span className="numeral">{annual ? C.member.priceAnnual : C.member.priceMonthly}</span>{' '}
            <span>{annual ? C.member.unitAnnual : C.member.unitMonthly}</span>
          </p>
          <p>{annual ? C.member.annualNote : C.member.monthlyNote}</p>
          <p>{C.member.why}</p>
          <ul className="checklist">{C.member.features.map((t) => <li key={t}>{t}</li>)}</ul>
          <button type="button" className="btn btn-primary" onClick={reserve}>{C.member.cta}</button>
        </article>
        <article className="plan surface-bone" aria-labelledby="plan-circle">
          <h3 id="plan-circle">{C.circle.name}</h3>
          <p className="price"><span className="numeral">{C.circle.price}</span> <span>{C.circle.unit}</span></p>
          <p>{C.circle.tagline}</p>
          <ul className="checklist">{C.circle.features.map((t) => <li key={t}>{t}</li>)}</ul>
          <button type="button" className="btn btn-outline" onClick={reserve}>{C.circle.cta}</button>
        </article>
      </div>

      <div className="fund">
        <p className="label">{C.fund.eyebrow}</p>
        <h3>{C.fund.title} <span className="accent">{C.fund.titleAccent}</span></h3>
        <p>{C.fund.body}</p>
        <p className="source">{C.fund.note}</p>
        <button type="button" className="btn btn-dark" onClick={reserve}>{C.fund.cta}<Arrow /></button>
      </div>
    </Section>
  );
}

/** One calculator input: visible label, minus and plus buttons, and a numeric text box (no drag needed). */
function NumberField({ label, value, limits, onChange, prefix = '' }) {
  const C = landing.s15Calculator;
  const id = useId();
  const [text, setText] = useState(String(value));
  const [err, setErr] = useState('');
  useEffect(() => { setText(String(value)); }, [value]);
  const commit = () => {
    const t = text.trim();
    if (!/^\d+$/.test(t)) { setErr(C.errors.numbersOnly); return; } // keep what she typed and the last valid total; say why
    const n = Number(t);
    const c = clamp(n, limits);
    setErr(c !== n ? C.errors.clamp(limits.min, limits.max) : '');
    setText(String(c));
    onChange(c);
  };
  const step = (d) => { setErr(''); onChange(clamp(value + d * limits.step, limits)); };
  return (
    <div className="field calc-field">
      <label htmlFor={id}>{label}</label>
      <div className="stepper">
        <button type="button" className="btn btn-outline btn-icon" aria-label={C.decrease(label)} onClick={() => step(-1)}><span aria-hidden="true">−</span></button>
        <span className="stepper-prefix" aria-hidden="true">{prefix}</span>
        <input id={id} className="input" type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" value={text}
          aria-invalid={err ? 'true' : undefined} aria-describedby={err ? `${id}-err` : undefined}
          onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); } }} />
        <button type="button" className="btn btn-outline btn-icon" aria-label={C.increase(label)} onClick={() => step(1)}><span aria-hidden="true">+</span></button>
      </div>
      {err ? <p id={`${id}-err`} className="field-error"><span aria-hidden="true">!</span> {err}</p> : <p className="fine secondary">{limits.min}–{limits.max}</p>}
    </div>
  );
}

/** Section 15. Calculator (Bone). Estimate from her own numbers; the writer and mastermind prices are editable assumptions. */
export function Calculator() {
  const C = landing.s15Calculator;
  const [v, setV] = useState({
    applications: LIMITS.applications.def, hireWriter: true, mastermindMonths: LIMITS.mastermindMonths.def,
    searchHoursPerWeek: LIMITS.searchHoursPerWeek.def, hourlyValue: LIMITS.hourlyValue.def,
    writerCost: LIMITS.writerCost.def, mastermindMonth: LIMITS.mastermindMonth.def,
  });
  const set = (k) => (n) => setV((o) => ({ ...o, [k]: n }));
  const r = compare(v);

  // Spoken result, debounced so a held button does not flood a screen reader.
  const summary = `${C.ledger.grantWriters(money(r.alone.writerCost))}. ${C.ledger.masterminds(money(r.alone.mastermindCost))}. ${C.difference(money(r.difference))}`;
  const [spoken, setSpoken] = useState('');
  useEffect(() => { const t = setTimeout(() => setSpoken(summary), 400); return () => clearTimeout(t); }, [summary]);

  return (
    <Section id="calculator" surface="bone" label="15">
      <Head id="calculator" eyebrow={C.eyebrow} title={C.title} accent={C.titleAccent} />
      <div className="calc">
        <div className="calc-inputs">
          <NumberField label={C.inputs.applications} value={v.applications} limits={LIMITS.applications} onChange={set('applications')} />
          <div className="field">
            <label className="check"><input type="checkbox" checked={v.hireWriter} onChange={(e) => setV((o) => ({ ...o, hireWriter: e.target.checked }))} /> {C.inputs.hireWriter}</label>
          </div>
          <NumberField label={C.inputs.mastermindMonths} value={v.mastermindMonths} limits={LIMITS.mastermindMonths} onChange={set('mastermindMonths')} />
          <NumberField label={C.inputs.searchHours} value={v.searchHoursPerWeek} limits={LIMITS.searchHoursPerWeek} onChange={set('searchHoursPerWeek')} />
          <NumberField label={C.inputs.hourValue} value={v.hourlyValue} limits={LIMITS.hourlyValue} onChange={set('hourlyValue')} prefix="$" />
          <details className="assumptions">
            <summary>{C.assumptionsTitle}</summary>
            <p>{C.assumptions(money(v.writerCost), money(v.mastermindMonth), money(GRANT_ADDON_FEE))}</p>
            <NumberField label={C.assumptionInputs.writerCost} value={v.writerCost} limits={LIMITS.writerCost} onChange={set('writerCost')} prefix="$" />
            <NumberField label={C.assumptionInputs.mastermindMonth} value={v.mastermindMonth} limits={LIMITS.mastermindMonth} onChange={set('mastermindMonth')} prefix="$" />
          </details>
        </div>
        <div className="calc-result">
          <div className="ledger">
            <div className="ledger-col">
              <h3 className="label">{C.ledger.onYourOwn}</h3>
              <p>{C.ledger.grantWriters(money(r.alone.writerCost))}</p>
              <p>{C.ledger.masterminds(money(r.alone.mastermindCost))}</p>
              <p className="numeral" data-testid="calc-alone">{money(r.alone.total)}</p>
            </div>
            <div className="ledger-col ledger-fanm">
              <h3 className="label">{C.ledger.insideFanm}</h3>
              <p>{C.ledger.membership(money(r.inside.membership))}</p>
              <p>{C.ledger.grantWriting(v.hireWriter ? money(r.inside.grantWriting) : money(0))}</p>
              <p className="numeral" data-testid="calc-inside">{money(r.inside.total)}</p>
            </div>
          </div>
          <p className="calc-diff">{C.difference(money(r.difference))}</p>
          <p>{C.searchTime(money(v.searchHoursPerWeek * 52 * v.hourlyValue))}</p>
          <p className="source">{C.searchTimeNote}</p>
          <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{spoken}</p>
          <p className="fine">{C.disclaimer}</p>
          <Link to="/scorecard" className="btn btn-primary">{C.cta}<Arrow /></Link>
        </div>
      </div>
    </Section>
  );
}
