import { useState } from 'react';
import { Link } from 'react-router-dom';
import { common, landing } from '../../lib/copy/index.js';
import { isHttps } from '../../lib/stats.js';
import { Arrow } from '../../components/Arrow.jsx';
import { Head, Section } from './Section.jsx';

// Internal means one leading slash. "//host" is protocol-relative (an outside site), so it is not internal.
const isInternal = (href) => typeof href === 'string' && href.startsWith('/') && !href.startsWith('//');

/** 6. FAQ (Paper). Native <details>. A link goes to a page of ours (starts with "/") or to an https site in a new tab. */
export function Faq() {
  const C = landing.s06Faq;
  return (
    <Section id={C.id} surface="paper" label="6">
      <Head id={C.id} eyebrow={C.eyebrow} title={C.title} accent={C.titleAccent} />
      <div className="faq">
        {C.items.map((it) => (
          <details key={it.id} id={`faq-${it.id}`}>
            <summary>{it.q}</summary>
            <p>{it.a}</p>
            {isInternal(it.linkHref) ? <p><Link to={it.linkHref}>{it.linkLabel}</Link></p> : null}
            {isHttps(it.linkHref) ? (
              <p><a href={it.linkHref} target="_blank" rel="noopener noreferrer">{it.linkLabel}<span className="sr-only"> ({common.a11y.opensNewTab})</span></a></p>
            ) : null}
          </details>
        ))}
      </div>
    </Section>
  );
}

/** 7. The Letter (Blush). Paragraph 1 shows; the rest sit behind "Read the whole letter". */
export function Letter() {
  const C = landing.s07Letter;
  const [open, setOpen] = useState(false);
  const [first, ...rest] = C.paragraphs;
  return (
    <Section id="letter" surface="blush" label="7">
      <Head id="letter" eyebrow={C.eyebrow} title={C.title} accent={C.titleAccent} end={C.titleEnd} />
      <div className="letter">
        <p className="dropcap lead">{first}</p>
        <div id="letter-more" hidden={!open}>
          {rest.map((t) => <p key={t}>{t}</p>)}
          <p className="signature accent">{C.signature}</p>
        </div>
        <p>
          <button type="button" className="btn btn-outline" aria-expanded={open} aria-controls="letter-more" onClick={() => setOpen((o) => !o)}>
            {open ? C.readLess : C.readMore}
          </button>
        </p>
        <Link to="/scorecard" className="btn btn-primary">{C.cta}<Arrow /></Link>
      </div>
    </Section>
  );
}

/** 8. Closing (Forest). One primary button. The FANM watermark is CSS text, so it is never read. */
export function Closing() {
  const C = landing.s08Closing;
  return (
    <section id="closing" className="section closing surface-forest" aria-labelledby="closing-h">
      <div className="container">
        <p className="label">{C.eyebrow}</p>
        <h2 id="closing-h">{C.title} <span className="accent">{C.titleAccent}</span></h2>
        <p>{C.body}</p>
        <div id="closing-actions" className="actions">
          <Link to="/scorecard" className="btn btn-primary">{C.cta}<Arrow /></Link>
        </div>
        <p className="label">{C.trust}</p>
        <p className="watermark wordmark" aria-hidden="true" data-text={common.brand.wordmark} />
      </div>
    </section>
  );
}
