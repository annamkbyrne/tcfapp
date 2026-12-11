import { useRef, useState } from 'react';
import { landing } from '../../lib/copy/index.js';
import { DEMO_MODE } from '../../lib/demo.js';
import { Arrow } from '../../components/Arrow.jsx';
import { Carousel } from '../../components/Carousel.jsx';
import { SampleLabel } from '../../components/SampleLabel.jsx';
import { useDemo } from '../../components/DemoDialog.jsx';
import { Head, Section } from './Section.jsx';
import { goJoin, jumpTo } from './nav.js';

/** Section 9. What you get (Paper): six cards in a keyboard-friendly carousel. */
export function WhatYouGet() {
  const C = landing.s09WhatYouGet;
  return (
    <Section id="what-you-get" surface="paper" label="9">
      <Head id="what-you-get" eyebrow={C.eyebrow} title={C.title} accent={C.titleAccent} />
      <Carousel
        className="cards"
        label={C.regionLabel}
        hint={C.swipeHint}
        items={C.cards}
        prevLabel={C.previous}
        nextLabel={C.next}
        position={(i, n) => C.cardOf(i + 1, n)}
        announce={(i) => C.cardOf(i + 1, C.cards.length)}
        renderItem={(c) => (
          <article className="card surface-bone">
            <p className="numeral card-num" aria-hidden="true">{c.numeral}</p>
            <p className="label">{c.eyebrow}</p>
            <h3>{c.title}</h3>
            <p>{c.body}</p>
          </article>
        )}
      />
      <button type="button" className="btn btn-primary" onClick={goJoin}>{C.cta}<Arrow /></button>
    </Section>
  );
}

/** Section 10. The Fanm Path (Blush): ARIA tabs with a roving tabindex. */
export function Path() {
  const C = landing.s10Path;
  const [sel, setSel] = useState(0);
  const tabs = useRef([]);
  const n = C.stages.length;
  const move = (i) => { const k = (i + n) % n; setSel(k); tabs.current[k]?.focus(); };
  const onKey = (e) => {
    const map = { ArrowRight: sel + 1, ArrowLeft: sel - 1, Home: 0, End: n - 1 };
    if (e.key in map) { e.preventDefault(); move(e.key === 'Home' || e.key === 'End' ? map[e.key] : map[e.key]); }
  };
  const st = C.stages[sel];
  return (
    <Section id="path" surface="blush" label="10">
      <Head id="path" eyebrow={C.eyebrow} title={C.title} accent={C.titleAccent} />
      <p className="source">{C.hint}</p>
      <div className="tabs-scroll">
        <div role="tablist" aria-label={C.tablistLabel} className="tablist" onKeyDown={onKey}>
          {C.stages.map((s, i) => (
            <button
              key={s.name}
              ref={(el) => { tabs.current[i] = el; }}
              id={`path-tab-${i}`}
              role="tab"
              type="button"
              className="tab"
              aria-selected={i === sel}
              aria-controls="path-panel"
              tabIndex={i === sel ? 0 : -1}
              onClick={() => setSel(i)}
            >
              <span className="numeral" aria-hidden="true">{s.numeral}</span> {s.tabLabel}
            </button>
          ))}
        </div>
      </div>
      <div id="path-panel" role="tabpanel" aria-labelledby={`path-tab-${sel}`} tabIndex={0} className="tabpanel">
        <p className="label">{C.stageOf(sel + 1)}</p>
        <h3>{st.name}: <span className="accent">{st.headline}</span></h3>
        <p>{st.body}</p>
        <ul className="checklist">{st.checklist.map((t) => <li key={t}>{t}</li>)}</ul>
      </div>
    </Section>
  );
}

/** Section 11. Founding Giver spotlight (Oxblood). SAMPLE person; demo mode only. No photo asset exists yet. */
export function GiverSpotlight() {
  const C = landing.s11GiverSpotlight;
  const { openDemo } = useDemo();
  if (!DEMO_MODE) return null;
  const initials = C.name.split(' ').map((w) => w[0]).join('');
  return (
    <Section id="giver" surface="oxblood" label="11">
      <h2 id="giver-h" className="sr-only">{C.eyebrow}</h2>
      <div className="split giver">
        <div className="portrait surface-cocoa" aria-hidden="true"><span className="numeral">{initials}</span></div>
        <figure>
          <p className="label">{C.eyebrow}</p>
          <p><SampleLabel>{C.sampleBadge}</SampleLabel></p>
          <blockquote className="quote accent">{C.quote}</blockquote>
          <figcaption>
            <strong>{C.name}</strong>
            <span className="secondary"> {C.role}</span>
            <span className="source">{C.sampleNote}</span>
          </figcaption>
        </figure>
      </div>
      <button type="button" className="btn btn-light" onClick={() => openDemo('generic')}>{C.cta}<Arrow /></button>
    </Section>
  );
}

/** Section 12. Sample stories (Paper). Previous/Next and dots; no auto-advance. Demo mode only. */
export function SampleStories() {
  const C = landing.s12SampleStories;
  if (!DEMO_MODE) return null;
  return (
    <Section id="stories" surface="paper" label="12">
      <Head id="stories" eyebrow={C.eyebrow} title={C.title} accent={C.titleAccent} />
      <p className="label">{C.sampleLabel}</p>
      <ul className="figures">
        {C.stats.map((s) => (
          <li key={s.label}><span className="numeral">{s.value}</span><span>{s.label}</span></li>
        ))}
      </ul>
      <Carousel
        className="stories"
        label={C.sliderLabel}
        items={C.stories}
        prevLabel={C.previous}
        nextLabel={C.next}
        position={(i, n) => C.storyOf(i + 1, n)}
        announce={(i) => `${C.storyOf(i + 1, C.stories.length)}: ${C.stories[i].name}, ${C.stories[i].sample}`}
        dotLabel={(i, n) => `${C.dotLabel(i + 1, n)}: ${C.stories[i].name}, ${C.stories[i].sample}`}
        dotsLabel={C.sliderLabel}
        renderItem={(s) => (
          <article className="story surface-bone">
            <p><SampleLabel>{s.sample}</SampleLabel> <span className="label">{s.kicker}</span></p>
            <p className="numeral">{s.amount}</p>
            <p className="source">{s.caption}</p>
            <blockquote className="accent quote">{s.quote}</blockquote>
            <p><strong>{s.name}</strong> <span className="secondary">{s.detail}</span></p>
          </article>
        )}
      />
    </Section>
  );
}

/** Section 13. Our partners (Bone). Six fictional names as text; demo mode only. */
export function Partners() {
  const C = landing.s13Partners;
  if (!DEMO_MODE) return null;
  return (
    <Section id="partners" surface="bone" label="13">
      <Head id="partners" eyebrow={C.eyebrow} title={C.title} accent={C.titleAccent} />
      <p className="label">{C.sampleLabel}</p>
      <ul className="logos" aria-label={C.listLabel}>
        {C.logos.map((l) => (
          <li key={l.name} className="logo-tile">
            <span aria-hidden="true" className="logo-name">{l.name}</span>
            <span className="sr-only">{C.logoAlt(l.name)}</span>
            {l.tag ? <span className="source" aria-hidden="true">{l.tag}</span> : null}
            <SampleLabel />
          </li>
        ))}
      </ul>
      <p>{C.note}</p>
      <button type="button" className="btn btn-dark" onClick={() => jumpTo('partners-investors')}>{C.cta}<Arrow /></button>
    </Section>
  );
}
