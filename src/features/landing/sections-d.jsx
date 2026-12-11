import { useEffect } from 'react';
import { common, landing } from '../../lib/copy/index.js';
import { getStat, isHttps, statsForSection } from '../../lib/stats.js';
import { Arrow } from '../../components/Arrow.jsx';
import { StatFigure } from '../../components/StatFigure.jsx';
import { SampleLabel } from '../../components/SampleLabel.jsx';
import { useDemo } from '../../components/DemoDialog.jsx';
import { Head, Section } from './Section.jsx';
import { goJoin, jumpTo } from './nav.js';

/** Section 16. The Letter (Blush). The drop cap is CSS (::first-letter), so the first word is never split for screen readers. */
export function Letter() {
  const C = landing.s16Letter;
  const { openDemo } = useDemo();
  return (
    <Section id="letter" surface="blush" label="16">
      <Head id="letter" eyebrow={C.eyebrow} title={C.title} accent={C.titleAccent} end={C.titleEnd} />
      <div className="letter">
        {C.paragraphs.map((p, i) => <p key={i} className={i === 0 ? 'dropcap' : undefined}>{p}</p>)}
        <p className="accent signature">{C.signature}</p>
      </div>
      <div className="actions">
        <button type="button" className="btn btn-primary" onClick={goJoin}>{C.joinCta}</button>
        <button type="button" className="btn btn-dark" onClick={() => openDemo('generic')}>{C.giverCta}</button>
      </div>
    </Section>
  );
}

/** Section 17. FAQ (Paper): native details, in the order the copy gives. A #faq-<id> hash opens that answer. */
export function Faq() {
  const C = landing.s17Faq;
  useEffect(() => {
    const m = /^#faq-(.+)$/.exec(location.hash);
    if (!m) return;
    const d = document.getElementById(`faq-${m[1]}`);
    if (d) { d.open = true; d.querySelector('summary')?.focus(); }
  }, []);
  return (
    <Section id="faq" surface="paper" label="17">
      <Head id="faq" eyebrow={C.eyebrow} title={C.title} accent={C.titleAccent} />
      <div className="faq">
        {C.items.map((it) => (
          <details key={it.id} id={`faq-${it.id}`}>
            <summary>{it.q}</summary>
            <p>{it.a}</p>
            {it.linkHref ? (
              it.linkHref.startsWith('#')
                ? <p><a href={it.linkHref} onClick={(e) => { e.preventDefault(); jumpTo(it.linkHref.slice(1)); }}>{it.linkLabel}</a></p>
                : !isHttps(it.linkHref) ? null : <p><a href={it.linkHref} target="_blank" rel="noopener noreferrer">{it.linkLabel}<span className="sr-only"> ({common.a11y.opensNewTab})</span></a></p>
            ) : null}
          </details>
        ))}
      </div>
    </Section>
  );
}

/** Section 18. Partners & investors (Ink). Stat tiles come from content/stats.json; dropped stats leave no tile. */
export function PartnersInvestors() {
  const C = landing.s18PartnersInvestors;
  const { openDemo } = useDemo();
  let stats = C.statIds.map(getStat).filter(Boolean);
  if (!stats.length) stats = statsForSection(18).filter((s) => s.source_url);
  const B = C.blocks;
  return (
    <Section id="partners-investors" surface="ink" label="18">
      <Head id="partners-investors" eyebrow={C.eyebrow} title={C.title} accent={C.titleAccent} />
      <p>{C.body}</p>
      <div className="stats">
        {stats.map((s) => <StatFigure key={s.id} stat={{ ...s, claim: C.statTileLabels?.[s.id] ?? s.claim }} />)}
        <figure className="stat">
          <p className="numeral stat-value">{C.countiesTile.value}</p>
          <figcaption><span className="stat-claim">{C.countiesTile.label}</span></figcaption>
        </figure>
      </div>
      <div className="blocks">
        {Object.entries(B).map(([k, b]) => (
          <article key={k} className="block" aria-labelledby={`block-${k}`}>
            <p className="label">{b.label}</p>
            <h3 id={`block-${k}`}>{b.title} <span className="accent">{b.titleAccent}</span></h3>
            <p>{b.body}</p>
          </article>
        ))}
      </div>
      <div className="banner surface-terracotta">
        <h3>{C.banner.title}</h3>
        <p>{C.banner.body}</p>
        <table className="packages">
          <caption>{C.banner.packagesLabel} <SampleLabel always>{common.sample.illustrative}</SampleLabel></caption>
          <tbody>
            {C.banner.packages.map((p) => (
              <tr key={p.name}><th scope="row">{p.name}</th><td className="numeral-sm">{p.price}</td><td>{p.body}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="fine">{C.banner.priceNote}</p>
        <p>{C.banner.note}</p>
        <div className="actions">
          <button type="button" className="btn btn-light" onClick={() => openDemo('generic')}>{C.banner.ctaPrimary}<Arrow /></button>
          <button type="button" className="btn btn-outline" onClick={() => openDemo('generic')}>{C.banner.ctaSecondary}<Arrow /></button>
        </div>
      </div>
    </Section>
  );
}

/** Section 19. Closing CTA (Forest). */
export function Closing() {
  const C = landing.s19Closing;
  const { openDemo } = useDemo();
  return (
    <Section id="closing" surface="forest" label="19" className="closing">
      <p className="watermark wordmark" aria-hidden="true" data-text={common.brand.wordmark} />
      <p className="label">{C.eyebrow}</p>
      <h2 id="closing-h">{C.title} <span className="accent">{C.titleAccent}</span></h2>
      <p>{C.body}</p>
      <div id="closing-actions" className="actions">
        <button type="button" className="btn btn-primary" onClick={goJoin}>{C.ctaPrimary}</button>
        <button type="button" className="btn btn-outline" onClick={() => openDemo('generic')}>{C.ctaSecondary}</button>
      </div>
      <p className="source">{C.trust}</p>
      <p><a href="#partners-investors" onClick={(e) => { e.preventDefault(); jumpTo('partners-investors'); }}>{C.partnerLink}</a></p>
    </Section>
  );
}
