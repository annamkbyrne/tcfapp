import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { common, scorecard as copy } from '../../lib/copy/index.js';
import { QUESTION_IDS, QUESTIONS, score as scoreLocal, stageFor } from '../../lib/scorecard/index.js';
import { saveScorecard } from '../../lib/api.js';
import { useReducedMotion } from '../../components/hooks.js';
import { useDemo } from '../../components/DemoDialog.jsx';
import { Arrow } from '../../components/Arrow.jsx';
import { HelpLine } from '../../components/HelpLine.jsx';
import './scorecard.css';

// Everything here lives in React state only. Nothing from the Scorecard goes to any browser storage.
const TOTAL = QUESTION_IDS.length;
const isEmail = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.trim());
const COUNTY_API = { 'miami-dade': 'miami-dade', broward: 'broward', 'palm-beach': 'palm-beach', other: 'elsewhere' };
const titleFor = (step) => {
  const t = step === 'intro' ? copy.intro.title
    : typeof step === 'number' ? copy.progress.questionOf(step, TOTAL)
    : step === 'details' ? `${copy.emailStep.title} ${copy.emailStep.titleAccent}`
    : copy.results.scoreLabel;
  return `${t} · ${common.brand.name}`;
};

/** A small native confirm dialog. Staying is the default focus; Escape and the scrim also stay. */
function Confirm({ open, title, body, confirm, stay, onConfirm, onStay }) {
  const ref = useRef(null);
  const uid = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="glass-sheet confirm-dialog" aria-labelledby={`${uid}-title`} aria-describedby={`${uid}-body`}
      onClose={onStay} onClick={(e) => { if (e.target === ref.current) onStay(); }}>
      <h2 id={`${uid}-title`} className="demo-title">{title}</h2>
      <p id={`${uid}-body`}>{body}</p>
      <div className="dialog-actions">
        <button type="button" className="btn btn-primary" autoFocus onClick={onStay}>{stay}</button>
        <button type="button" className="btn btn-outline" onClick={onConfirm}>{confirm}</button>
      </div>
    </dialog>
  );
}

function TopBar({ step, onClose }) {
  const back = step !== 'intro' && step !== 1 && step !== 'results';
  return (
    <header className="sc-top">
      {back
        ? <button type="button" className="btn btn-outline" onClick={() => history.back()}><span aria-hidden="true">←</span> {common.buttons.back}</button>
        : <Link to="/" className="btn btn-outline" onClick={onClose}>{common.a11y.close}</Link>}
      <span className="wordmark sc-mark" aria-hidden="true">{common.brand.wordmark}</span>
    </header>
  );
}

function Meter({ value, max, label, text }) {
  return <progress className="meter" value={value} max={max} aria-label={label} aria-valuetext={text} />;
}

function Intro({ onStart, h1 }) {
  const C = copy.intro;
  return (
    <>
      <p className="label">{C.meta}</p>
      <h1 ref={h1} tabIndex={-1}>{C.title} <span className="accent">{C.titleAccent}</span></h1>
      <p>{C.body}</p>
      <button type="button" className="btn btn-primary" onClick={onStart}>{C.cta}<Arrow /></button>
      <p className="fine secondary">{C.note}</p>
    </>
  );
}

function Question({ q, value, onSelect, onNext, h1 }) {
  const C = copy.questions[q];
  const reduced = useReducedMotion();
  const [error, setError] = useState(false);
  const locked = useRef(false);
  const timer = useRef(0);
  const first = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const ids = Object.keys(QUESTIONS[q].options);

  const advance = (a) => {
    if (locked.current) return;
    locked.current = true; // one advance only, however many taps
    timer.current = setTimeout(() => onNext(a), reduced ? 0 : 250);
  };
  // Auto-advance only for a real pointer click. Keyboard and screen-reader selection never advances.
  const onClick = (a) => (e) => {
    const pointer = Boolean(e.nativeEvent.pointerType) || e.detail > 0;
    if (pointer) { setError(false); onSelect(a); advance(a); }
  };
  const submit = (e) => {
    e.preventDefault();
    if (!value) { setError(true); first.current?.focus(); return; }
    advance(value);
  };

  return (
    <form onSubmit={submit} noValidate>
      <p className="label" aria-hidden="true">{copy.progress.questionOf(q, TOTAL)}</p>
      <Meter value={q} max={TOTAL} label={copy.progress.label} text={copy.progress.questionOf(q, TOTAL)} />
      <fieldset aria-invalid={error ? 'true' : undefined} aria-describedby={error ? 'q-err' : undefined}>
        <legend>
          <h1 ref={h1} tabIndex={-1}>
            <span className="sr-only">{copy.progress.questionOf(q, TOTAL)}: </span>{C.text}
          </h1>
        </legend>
        <div className="answers">
          {ids.map((a, i) => (
            <label key={a} className={`answer${value === a ? ' is-selected' : ''}`} onClick={onClick(a)}>
              <input
                ref={i === 0 ? first : undefined}
                type="radio"
                name={`q${q}`}
                value={a}
                checked={value === a}
                onChange={() => { setError(false); onSelect(a); }}
              />
              <span>{C.answers[a]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {error ? <p id="q-err" className="field-error"><span aria-hidden="true">!</span> {q === 8 ? copy.errors.noAnswerPreferNot : copy.errors.noAnswer}</p> : null}
      <p className="fine secondary">{copy.controls.hintKeyboard}</p>
      <button type="submit" className="btn btn-primary" aria-disabled={!value}>{common.buttons.next}<Arrow /></button>
    </form>
  );
}

function Details({ h1, initial, onSubmit, busy, formError, serverFields }) {
  const C = copy.emailStep;
  const [name, setName] = useState(initial.name);
  const [email, setEmail] = useState(initial.email);
  const [county, setCounty] = useState(initial.county);
  const [errs, setErrs] = useState({});
  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const valid = name.trim() !== '' && isEmail(email);

  const check = (n = name, e = email) => ({
    name: n.trim() ? '' : copy.errors.nameMissing,
    email: !e.trim() ? copy.errors.emailMissing : isEmail(e) ? '' : !e.includes('@') ? copy.errors.emailMissingAt : copy.errors.emailInvalid,
  });
  const blur = (k) => () => setErrs((o) => ({ ...o, [k]: check()[k] }));
  const submit = (e) => {
    e.preventDefault();
    if (busy) return;
    const c = check();
    setErrs(c);
    if (c.name || c.email) { (c.name ? nameRef : emailRef).current?.focus(); return; }
    onSubmit({ name: name.trim(), email: email.trim(), county });
  };
  const nErr = [errs.name, errs.email].filter(Boolean).length;
  const countyErr = serverFields.includes('county') ? copy.errors.rejected : '';

  return (
    <form onSubmit={submit} noValidate onKeyDown={(e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); if (e.target === nameRef.current) emailRef.current?.focus(); else if (e.target === emailRef.current) document.getElementById('sc-county')?.focus(); } }}>
      <Meter value={TOTAL} max={TOTAL} label={copy.progress.label} text={C.title} />
      <h1 ref={h1} tabIndex={-1}>{C.title} <span className="accent">{C.titleAccent}</span></h1>
      <p className="fine secondary">{C.noEmailSent}</p>
      <div className="field">
        <label htmlFor="sc-name">{C.nameLabel}</label>
        <input ref={nameRef} id="sc-name" className="input" type="text" autoComplete="given-name" autoCapitalize="words" enterKeyHint="next" maxLength={60}
          value={name} onChange={(e) => { setName(e.target.value); if (errs.name) setErrs((o) => ({ ...o, name: check(e.target.value, email).name })); }} onBlur={blur('name')}
          aria-invalid={errs.name ? 'true' : undefined} aria-describedby={errs.name ? 'sc-name-err' : undefined} />
        {errs.name ? <p id="sc-name-err" className="field-error"><span aria-hidden="true">!</span> {errs.name}</p> : null}
      </div>
      <div className="field">
        <label htmlFor="sc-email">{C.emailLabel}</label>
        <input ref={emailRef} id="sc-email" className="input" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck="false" enterKeyHint="next"
          value={email} onChange={(e) => { setEmail(e.target.value); if (errs.email) setErrs((o) => ({ ...o, email: check(name, e.target.value).email })); }} onBlur={blur('email')}
          aria-invalid={errs.email ? 'true' : undefined} aria-describedby={errs.email ? 'sc-email-err' : 'sc-email-hint'} />
        {errs.email ? <p id="sc-email-err" className="field-error"><span aria-hidden="true">!</span> {errs.email}</p> : <p id="sc-email-hint" className="fine secondary">{C.emailHint}</p>}
      </div>
      <div className="field">
        <label htmlFor="sc-county">{C.countyLabel} <span className="secondary">({common.a11y.optional})</span></label>
        <select id="sc-county" className="input" autoComplete="off" value={county} onChange={(e) => setCounty(e.target.value)}
          aria-invalid={countyErr ? 'true' : undefined} aria-describedby={countyErr ? 'sc-county-err' : undefined}>
          <option value="">{C.countyPlaceholder}</option>
          {Object.entries(C.counties).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </select>
        {countyErr ? <p id="sc-county-err" className="field-error"><span aria-hidden="true">!</span> {countyErr}</p> : null}
      </div>
      {formError ? <p className="field-error" role="alert"><span aria-hidden="true">!</span> {formError}</p> : null}
      <p className="fine secondary">{C.why}</p>
      <button type="submit" className="btn btn-primary" aria-disabled={!valid || busy} aria-busy={busy || undefined} aria-describedby="sc-helper">
        {busy ? copy.status.saving : C.submit}<Arrow />
      </button>
      <p id="sc-helper" className="fine secondary">{valid ? '' : C.disabledHint}</p>
      <p className="sr-only" role="status" aria-live="polite">{nErr ? copy.errors.summary(nErr) : ''}</p>
    </form>
  );
}

function Results({ h1, name, county, result, save, onRetry, onRetake }) {
  const R = copy.results;
  const { openDemo } = useDemo();
  const stage = copy.stages[result.stage] ?? copy.stages[stageFor(result.score).id];
  const countyLabel = county && county !== 'other' ? copy.emailStep.counties[county] : '';
  const greeting = name ? (countyLabel ? R.greetingCounty(name, countyLabel) : R.greeting(name)) : R.greetingNoName;
  const statusText = {
    idle: '', saving: copy.status.saving, saved: common.notices.savedOk,
    recovered: `${common.notices.backOnline} ${common.notices.savedOk}`,
    offline: copy.errors.offline, timeout: copy.errors.saveFailed, server: copy.errors.saveFailed,
    busy: copy.errors.rateLimited, failed: copy.errors.generic,
  }[save] ?? '';
  const retryable = ['offline', 'timeout', 'server', 'busy'].includes(save);

  return (
    <>
      <h1 ref={h1} tabIndex={-1}>{greeting}</h1>
      <div className="save-status" role="status" aria-live="polite">
        {statusText ? <p className={retryable || save === 'failed' ? 'notice' : 'fine'}>{statusText}</p> : null}
      </div>
      {retryable ? <button type="button" className="btn btn-outline" onClick={onRetry}>{R.retry}</button> : null}

      <section aria-labelledby="r-score" className="r-block">
        <h2 id="r-score" className="label">{R.scoreLabel}</h2>
        <p className="r-score numeral" data-testid="score">{R.scoreOf(result.score)}</p>
        <Meter value={result.score} max={100} label={R.barLabel} text={R.scoreOf(result.score)} />
      </section>
      <section aria-labelledby="r-stage" className="r-block">
        <h2 id="r-stage" className="label">{R.stageLabel}</h2>
        <p className="r-stage" data-testid="stage">{R.stageOf(stage.label)}</p>
        <p className="accent r-headline">{stage.headline}</p>
      </section>
      <section aria-labelledby="r-fixes" className="r-block">
        <h2 id="r-fixes">{R.fixesTitle}</h2>
        {result.topFixes.length ? (
          <>
            <p className="secondary">{R.fixesIntro}</p>
            <ol className="fixes">{result.topFixes.map((q) => <li key={q}>{copy.questions[q].fix}</li>)}</ol>
          </>
        ) : <p>{R.fixesNoneLeft}</p>}
      </section>
      <section aria-labelledby="r-plan" className="r-block plan-card surface-forest">
        <h2 id="r-plan">{R.planTitle}</h2>
        <p className="r-plan-name">{stage.plan}</p>
        <p>{stage.planNote}</p>
      </section>
      <p className="fine secondary">{R.noPromise}</p>
      <div className="actions">
        <button type="button" className="btn btn-primary" onClick={() => openDemo('results')}>{R.nextStep}<Arrow /></button>
        <button type="button" className="btn btn-outline" onClick={onRetake}>{R.retake}</button>
      </div>
      <p className="fine secondary">{R.noEmailSent}</p>
    </>
  );
}

export default function Scorecard() {
  const location = useLocation();
  const h1 = useRef(null);
  const [step, setStep] = useState('intro');
  const [answers, setAnswers] = useState({});
  const [who, setWho] = useState({ name: '', email: location.state?.email ?? '', county: '' });
  const [result, setResult] = useState(null);
  const [save, setSave] = useState('idle');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [serverFields, setServerFields] = useState([]);
  const [announce, setAnnounce] = useState('');
  const [confirm, setConfirm] = useState(null); // 'leave' | 'retake' | null
  const navigate = useNavigate();
  const body = useRef(null);
  const retried = useRef(false);

  // History: each step is an entry, so the system Back button (and iOS edge swipe) steps back one screen.
  useEffect(() => {
    // Drop React Router's `usr` slot: the hero email must not stay in history or survive a reload.
    const { usr: _usr, ...rest } = history.state || {};
    history.replaceState({ ...rest, step: 'intro' }, '');
    const onPop = (e) => {
      const s = e.state?.step;
      setStep((cur) => {
        if (s === undefined || s === 'intro') return 'intro';
        return s;
      });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const go = useCallback((s) => { history.pushState({ ...(history.state || {}), step: s }, ''); setStep(s); }, []);

  // Never show a step whose inputs are gone (for example after a reload).
  const shown = (() => {
    if (typeof step === 'number') { for (let i = 1; i < step; i++) if (!answers[i]) return 'intro'; return step; }
    if (step === 'details' && !QUESTION_IDS.every((q) => answers[q])) return 'intro';
    if (step === 'results' && !result) return QUESTION_IDS.every((q) => answers[q]) ? 'details' : 'intro';
    return step;
  })();

  // Move focus to the new heading and update the title on every step change.
  useEffect(() => { document.title = titleFor(shown); h1.current?.focus(); window.scrollTo(0, 0); }, [shown]);

  const send = useCallback(async () => {
    const r = await saveScorecard(body.current);
    if (r.kind === 'ok') { setSave('saved'); return r; }
    return r;
  }, []);

  const finish = async (details) => {
    setWho(details);
    setBusy(true); setFormError(''); setServerFields([]);
    const county = COUNTY_API[details.county] ?? null;
    body.current = { answers: Object.fromEntries(QUESTION_IDS.map((q) => [String(q), answers[q]])), county };
    const local = scoreLocal(answers);
    setSave('saving');
    setAnnounce(copy.status.savingSpoken);
    const r = await send();
    setBusy(false);
    if (r.kind === 'invalid') { setSave('idle'); setServerFields(r.fields); setFormError(copy.errors.rejected); return; }
    retried.current = false;
    if (r.kind === 'ok') {
      const s = r.result;
      const ok = s && typeof s.score === 'number' && copy.stages[s.stage] && Array.isArray(s.topFixes);
      setResult(ok ? { ...local, score: s.score, stage: s.stage, topFixes: s.topFixes } : local);
    } else {
      setResult(local);
      setSave(r.kind === 'failed' ? 'failed' : r.reason);
    }
    setAnnounce(copy.status.resultsReady);
    go('results');
  };

  const retry = useCallback(async (auto = false) => {
    if (!body.current) return;
    setSave('saving');
    const r = await send();
    if (r.kind === 'ok') { setSave(auto ? 'recovered' : 'saved'); return; }
    setSave(r.kind === 'retry' ? r.reason : 'failed');
  }, [send]);

  // One automatic retry when the browser comes back online.
  useEffect(() => {
    const on = () => { if (['offline', 'timeout', 'server', 'busy'].includes(save) && !retried.current) { retried.current = true; retry(true); } };
    window.addEventListener('online', on);
    return () => window.removeEventListener('online', on);
  }, [save, retry]);

  const doRetake = () => {
    setConfirm(null);
    setAnnounce('');
    setAnswers({}); setResult(null); setSave('idle'); setFormError(''); setServerFields([]); body.current = null;
    go('intro');
  };
  const retake = () => { if (save === 'saving') setConfirm('retake'); else doRetake(); };
  // Close mid-quiz asks first; with nothing answered, or on the results, it just leaves.
  const onClose = (e) => {
    if (shown !== 'results' && Object.keys(answers).length > 0) { e.preventDefault(); setConfirm('leave'); }
  };

  const select = (q) => (a) => setAnswers((o) => ({ ...o, [q]: a }));
  const next = (q) => () => go(q === TOTAL ? 'details' : q + 1);

  return (
    <div className="sc-page surface-paper">
      <TopBar step={shown} onClose={onClose} />
      <main className="sc-main" id="main">
        {shown === 'intro' ? <Intro h1={h1} onStart={() => go(1)} /> : null}
        {typeof shown === 'number' ? (
          <Question key={shown} q={shown} h1={h1} value={answers[shown]} onSelect={select(shown)} onNext={next(shown)} />
        ) : null}
        {shown === 'details' ? <Details h1={h1} initial={who} onSubmit={finish} busy={busy} formError={formError} serverFields={serverFields} /> : null}
        {shown === 'results' && result ? (
          <Results h1={h1} name={who.name} county={who.county} result={result} save={save} onRetry={() => retry(false)} onRetake={retake} />
        ) : null}
        <HelpLine />
      </main>
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>
      <Confirm open={confirm === 'leave'} title={copy.leaveConfirm.title} body={copy.leaveConfirm.body} confirm={copy.leaveConfirm.leave} stay={copy.leaveConfirm.stay}
        onConfirm={() => { setConfirm(null); navigate('/'); }} onStay={() => setConfirm(null)} />
      <Confirm open={confirm === 'retake'} title={copy.retakeConfirm.title} body={copy.retakeConfirm.body} confirm={copy.retakeConfirm.retake} stay={copy.retakeConfirm.stay}
        onConfirm={doRetake} onStay={() => setConfirm(null)} />
    </div>
  );
}
