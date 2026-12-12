import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { common, scorecard as copy } from '../../lib/copy/index.js';
import { QUESTION_IDS, QUESTIONS, score as scoreLocal, stageFor } from '../../lib/scorecard/index.js';
import { saveScorecard } from '../../lib/api.js';
import { RESOURCES } from '../../lib/resources/data.js';
import { adviceFallback, countyChoice, match, resultsLink } from '../../lib/resources/index.js';
import { useReducedMotion } from '../../components/hooks.js';
import { usePage } from '../../components/usePage.js';
import { Arrow } from '../../components/Arrow.jsx';
import { HelpLine } from '../../components/HelpLine.jsx';
import { ProgramCard } from '../../components/ProgramCard.jsx';
import './scorecard.css';

// Everything here lives in React state only. Nothing from the Scorecard goes to any browser storage.
// Questions 1 to 8 are scored; question 9 (the county) is not. Its answers: miami-dade, broward, palm-beach, other, rather-not.
const COUNTY_STEP = copy.progress.total;
const RETRY_DELAY_MS = 3000;
const COUNTY_IDS = Object.keys(copy.county.answers);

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
  const back = typeof step === 'number' && step > 1;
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

/** The three lines shown before any tap on question 1. */
function Notices() {
  const N = copy.notices;
  return (
    <div className="notice sc-notices" role="group" aria-labelledby="sc-notices-h">
      <p id="sc-notices-h" className="label">{N.title}</p>
      <ul className="plain-list">
        <li>{N.tapToMove}</li>
        <li>{N.privacy}</li>
        <li>{N.guide}</li>
      </ul>
    </div>
  );
}

/** One radio group: a scored question (1 to 8) or the county step (9). A tap with a pointer moves on after a beat. */
function Step({ q, value, onSelect, onNext, h1 }) {
  const county = q === COUNTY_STEP;
  const C = county ? copy.county : copy.questions[q];
  const ids = county ? COUNTY_IDS : Object.keys(QUESTIONS[q].options);
  const answerText = county ? copy.county.answers : C.answers;
  const reduced = useReducedMotion();
  const [error, setError] = useState(false);
  const locked = useRef(false);
  const timer = useRef(0);
  const first = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const advance = (a) => {
    if (locked.current) return;
    locked.current = true; // one advance only, however many taps
    timer.current = setTimeout(() => onNext(a), reduced ? 0 : 250);
  };
  // Auto-advance only for a real pointer click on a scored question. Keyboard and screen-reader selection never
  // advances, and the county step always waits for "Show my results" (it has a privacy line to read first).
  const onClick = (a) => (e) => {
    const pointer = Boolean(e.nativeEvent.pointerType) || e.detail > 0;
    if (pointer) { setError(false); onSelect(a); if (!county) advance(a); }
  };
  const submit = (e) => {
    e.preventDefault();
    if (!value) { setError(true); first.current?.focus(); return; }
    advance(value);
  };
  const errorText = county ? copy.errors.noCounty : q === 8 ? copy.errors.noAnswerPreferNot : copy.errors.noAnswer;

  return (
    <form onSubmit={submit} noValidate>
      <p className="label" aria-hidden="true">{copy.progress.questionOf(q, copy.progress.total)}</p>
      <Meter value={q} max={copy.progress.total} label={copy.progress.label} text={copy.progress.questionOf(q, copy.progress.total)} />
      {q === 1 ? <Notices /> : null}
      <fieldset aria-invalid={error ? 'true' : undefined} aria-describedby={error ? 'q-err' : undefined}>
        <legend>
          <h1 ref={h1} tabIndex={-1}>
            <span className="sr-only">{copy.progress.questionOf(q, copy.progress.total)}: </span>{county ? C.title : C.text}
          </h1>
        </legend>
        {county ? <p className="secondary">{C.why}</p> : null}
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
              <span className="answer-text">{answerText[a]}</span>
              <span className="answer-check" aria-hidden="true">✓</span>
            </label>
          ))}
        </div>
      </fieldset>
      {error ? <p id="q-err" className="field-error"><span aria-hidden="true">!</span> {errorText}</p> : null}
      {county ? <p className="fine secondary">{C.privacy}</p> : <p className="fine secondary">{copy.controls.hintKeyboard}</p>}
      <button type="submit" className="btn btn-primary" aria-disabled={!value}>{county ? C.next : common.buttons.next}<Arrow /></button>
    </form>
  );
}

function Results({ h1, result, countyId, onRetake }) {
  const R = copy.results;
  const stage = copy.stages[result.stage] ?? copy.stages[stageFor(result.score).id];
  const choice = countyChoice(countyId);
  const countyLabel = choice.link || choice.api === 'elsewhere' ? copy.county.answers[countyId] : '';
  const stageId = result.stage;
  let programs = match(RESOURCES, stageId, choice.match);
  const none = programs.length === 0;
  if (none) programs = adviceFallback(RESOURCES, choice.match);
  const P = R.programs;

  return (
    <>
      <section className="score-card surface-cocoa" aria-labelledby="r-h">
        <h1 id="r-h" ref={h1} tabIndex={-1}>{R.heading(result.score)}</h1>
        <p className="score-card-value numeral" aria-hidden="true" data-testid="score">{result.score}</p>
        <Meter value={result.score} max={100} label={R.barLabel} text={R.scoreOf(result.score)} />
        <p className="score-card-stage" data-testid="stage">{countyLabel ? R.stageLine(stage.label, countyLabel) : R.stageLineNoCounty(stage.label)}</p>
        <p className="score-card-headline accent">{stage.headline}</p>
        <p className="secondary">{R.guide}</p>
      </section>
      <p>
        <Link className="btn btn-primary" to={resultsLink(stageId, choice.link)}>
          {choice.link ? R.ctaCounty(copy.county.answers[choice.link]) : R.ctaAll}<Arrow />
        </Link>
      </p>

      <section aria-labelledby="r-fixes" className="r-block">
        <h2 id="r-fixes">{R.fixesTitle}</h2>
        {result.topFixes.length ? (
          <>
            <p className="secondary">{R.fixesIntro}</p>
            <ol className="next-steps" role="list">
              {result.topFixes.map((q) => (
                <li key={q} className="next-step"><p className="next-step-title">{copy.questions[q].fix}</p></li>
              ))}
            </ol>
          </>
        ) : <p>{R.fixesNoneLeft}</p>}
      </section>

      <section aria-labelledby="r-programs" className="r-block">
        <h2 id="r-programs">{P.title}</h2>
        <p className="secondary">{none ? P.emptyLine : P.intro}</p>
        {programs.length ? (
          <ul className="program-list">
            {programs.map((r) => <ProgramCard key={r.id} r={r} stage={stageId} county={choice.link} headingLevel={3} />)}
          </ul>
        ) : null}
        {none ? <p><Link to="/resources">{P.emptyLink}</Link></p> : null}
      </section>

      <section aria-labelledby="r-plan" className="r-block plan-card surface-forest">
        <h2 id="r-plan">{R.planTitle}</h2>
        <p className="r-plan-name">{stage.plan}</p>
        <p>{stage.planNote}</p>
      </section>
      <p className="fine secondary">{common.privacy.line}</p>
      <div className="actions">
        <button type="button" className="btn btn-outline" onClick={onRetake}>{R.retake}</button>
      </div>
    </>
  );
}

export default function Scorecard() {
  usePage(common.titles.scorecard);
  const navigate = useNavigate();
  const h1 = useRef(null);
  const [step, setStep] = useState(1); // 1..9, or 'results'
  const [answers, setAnswers] = useState({});
  const [countyId, setCountyId] = useState('');
  const [result, setResult] = useState(null);
  const [announce, setAnnounce] = useState('');
  const [leave, setLeave] = useState(false);
  const stopRetry = useRef(null);
  const firstRun = useRef(true);
  const mounted = useRef(true);

  // History: each step is an entry, so the system Back button (and the iOS edge swipe) steps back one screen.
  useEffect(() => {
    mounted.current = true;
    history.replaceState({ ...(history.state || {}), step: 1 }, '');
    const onPop = (e) => setStep(e.state?.step ?? 1);
    window.addEventListener('popstate', onPop);
    return () => { mounted.current = false; window.removeEventListener('popstate', onPop); stopRetry.current?.(); };
  }, []);

  const go = useCallback((s) => { history.pushState({ ...(history.state || {}), step: s }, ''); setStep(s); }, []);

  // Never show a step whose inputs are gone (for example after a reload).
  const shown = (() => {
    if (typeof step === 'number') { for (let i = 1; i < step && i < COUNTY_STEP; i++) if (!answers[i]) return 1; if (step === COUNTY_STEP && !QUESTION_IDS.every((q) => answers[q])) return 1; return step; }
    return result ? 'results' : 1;
  })();

  // Move focus to the new heading on every step change (the first screen is handled by usePage).
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    h1.current?.focus();
    window.scrollTo(0, 0);
  }, [shown]);

  // The save is silent. If the network is down or the server is busy, try once more when the browser says it is back online.
  const save = useCallback(async (body) => {
    const r = await saveScorecard(body);
    if (r.kind !== 'retry' || !mounted.current) return; // none after she has left the page
    stopRetry.current?.();
    const again = () => { stopRetry.current?.(); stopRetry.current = null; saveScorecard(body); };
    if (navigator.onLine === false) {
      // Offline: one retry when the browser says it is back.
      window.addEventListener('online', again, { once: true });
      stopRetry.current = () => window.removeEventListener('online', again);
    } else {
      // Already online (busy or timed out): one retry after a short wait.
      const t = setTimeout(again, RETRY_DELAY_MS);
      stopRetry.current = () => clearTimeout(t);
    }
  }, []);

  const finish = () => {
    const choice = countyChoice(countyId);
    const body = { answers: Object.fromEntries(QUESTION_IDS.map((q) => [String(q), answers[q]])) };
    if (choice.api) body.county = choice.api; // "I'd rather not say" sends no county at all
    stopRetry.current?.();
    setResult(scoreLocal(answers));
    setAnnounce(copy.results.ready);
    go('results');
    save(body);
  };

  const retake = () => {
    stopRetry.current?.();
    setAnswers({}); setCountyId(''); setResult(null); setAnnounce('');
    go(1);
  };
  // Close mid-quiz asks first; with nothing answered, or on the results, it just leaves.
  const onClose = (e) => {
    if (shown !== 'results' && Object.keys(answers).length > 0) { e.preventDefault(); setLeave(true); }
  };

  const select = (q) => (a) => (q === COUNTY_STEP ? setCountyId(a) : setAnswers((o) => ({ ...o, [q]: a })));
  const next = (q) => () => (q === COUNTY_STEP ? finish() : go(q + 1));

  return (
    <div className="sc-page surface-paper">
      <TopBar step={shown} onClose={onClose} />
      <main className="sc-main" id="main" tabIndex={-1}>
        {typeof shown === 'number' ? (
          <Step key={shown} q={shown} h1={h1} value={shown === COUNTY_STEP ? countyId : answers[shown]} onSelect={select(shown)} onNext={next(shown)} />
        ) : null}
        {shown === 'results' && result ? <Results h1={h1} result={result} countyId={countyId} onRetake={retake} /> : null}
        <HelpLine />
      </main>
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>
      <Confirm open={leave} title={copy.leaveConfirm.title} body={copy.leaveConfirm.body} confirm={copy.leaveConfirm.leave} stay={copy.leaveConfirm.stay}
        onConfirm={() => { setLeave(false); navigate('/'); }} onStay={() => setLeave(false)} />
    </div>
  );
}
