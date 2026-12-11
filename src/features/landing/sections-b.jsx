import { Link } from 'react-router-dom';
import { common, landing } from '../../lib/copy/index.js';
import { Head, Section } from './Section.jsx';

/** 4. What you get (Paper), then the static Fanm Path (Blush). Every card says what exists today. */
export function WhatYouGet() {
  const C = landing.s04WhatYouGet;
  const P = C.path;
  return (
    <section id="what-you-get" className="section-stack" aria-labelledby="what-you-get-h" data-section="4">
      <div className="section surface-paper">
        <div className="container">
          <Head id="what-you-get" eyebrow={C.eyebrow} title={C.title} accent={C.titleAccent} />
          <ul className="card-grid" aria-label={C.listLabel}>
            {C.items.map((it) => (
              <li key={it.id} className="card-surface">
                <span className={`tag ${it.status === 'available' ? 'tag-grant' : 'tag-mentor'}`}>
                  {it.status === 'available' ? common.tags.availableNow : common.tags.coming}
                </span>
                <p className="label">{it.eyebrow}</p>
                <h3>{it.title}</h3>
                <p>{it.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div id="path" className="section surface-blush">
        <div className="container">
          <header className="head">
            <p className="label">{P.eyebrow}</p>
            <h3 id="path-h" className="h2-like">{P.title} <span className="accent">{P.titleAccent}</span></h3>
          </header>
          <ol className="card-grid path-list" aria-label={P.listLabel}>
            {P.stages.map((s, i) => (
              <li key={s.id} className="card-surface">
                <span className="numeral path-num" aria-hidden="true">{s.numeral}</span>
                <p className="label">{P.stageOf(i + 1)}</p>
                <h4>{s.name} <span className="accent">{s.headline}</span></h4>
                <p>{s.body}</p>
                <ul className="checklist">{s.checklist.map((t) => <li key={t}>{t}</li>)}</ul>
                <Link className="path-link" to={`/resources?stage=${s.id}`}>{P.programsLink(s.name)}</Link>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
