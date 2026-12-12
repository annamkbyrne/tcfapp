import { common, partners as P } from '../lib/copy/index.js';
import { DEMO_MODE } from '../lib/demo.js';
import { getStat } from '../lib/stats.js';
import { Arrow } from '../components/Arrow.jsx';
import { StatFigure } from '../components/StatFigure.jsx';
import { useDemo } from '../components/DemoDialog.jsx';
import { usePage } from '../components/usePage.js';
import '../features/partners/partners.css';

/** /partners: for sponsors, investors and Givers. Linked from the footer only. No form: every button opens the message-only dialog. */
export default function Partners() {
  usePage(common.titles.partners);
  const { openDemo } = useDemo();
  const stats = P.page.statIds.map(getStat).filter(Boolean);
  const blocks = Object.values(P.blocks);
  const pk = P.packages;

  return (
    <main id="main" tabIndex={-1} className="partners-page">
      <section className="section surface-ink" aria-labelledby="partners-h">
        <div className="container">
          <p className="label">{P.page.eyebrow}</p>
          <h1 id="partners-h">{P.page.title} <span className="accent">{P.page.titleAccent}</span></h1>
          <p className="lead">{P.page.body}</p>
          <div className="stats">
            {stats.map((s) => <StatFigure key={s.id} stat={s} />)}
            <figure className="stat">
              <p className="numeral stat-value">{P.page.countiesTile.value}</p>
              <figcaption><span className="stat-claim">{P.page.countiesTile.label}</span></figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="section surface-paper">
        <div className="container">
          <div className="blocks">
            {blocks.map((b) => (
              <article key={b.label} className="block">
                <p className="label">{b.label}</p>
                <h2>{b.title} <span className="accent">{b.titleAccent}</span></h2>
                <p>{b.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section surface-bone" aria-labelledby="packages-h">
        <div className="container">
          <h2 id="packages-h">{pk.title}</h2>
          <p>{pk.body}</p>
          {DEMO_MODE ? (
            <>
              <p className="label">{common.sample.illustrative}</p>
              <ul className="card-grid" aria-label={pk.listLabel}>
                {pk.items.map((it) => (
                  <li key={it.name} className="card-surface">
                    <span className="tag">{pk.illustrativeTag}</span>
                    <h3>{it.name}</h3>
                    <p className="numeral numeral-sm">{it.price}</p>
                    <p>{it.body}</p>
                  </li>
                ))}
              </ul>
              <p className="fine secondary">{pk.illustrativeNote}</p>
            </>
          ) : null}
          <p>{pk.note}</p>
          <div className="actions">
            <button type="button" className="btn btn-primary" onClick={() => openDemo()}>{pk.ctaPrimary}<Arrow /></button>
            <button type="button" className="btn btn-outline" onClick={() => openDemo()}>{pk.ctaSecondary}</button>
          </div>
        </div>
      </section>

      <section className="section surface-blush" aria-labelledby="givers-h">
        <div className="container">
          <p className="label">{P.givers.eyebrow}</p>
          <h2 id="givers-h">{P.givers.title} <span className="accent">{P.givers.titleAccent}</span></h2>
          <p>{P.givers.body}</p>
          <button type="button" className="btn btn-dark" onClick={() => openDemo()}>{P.givers.cta}<Arrow /></button>
        </div>
      </section>

      <section className="section surface-forest" aria-labelledby="gift-h">
        <div className="container">
          <p className="label">{P.gift.eyebrow}</p>
          <h2 id="gift-h">{P.gift.title} <span className="accent">{P.gift.titleAccent}</span></h2>
          <p>{P.gift.body}</p>
          <p className="fine secondary">{P.gift.note}</p>
          <button type="button" className="btn btn-light" onClick={() => openDemo()}>{P.gift.cta}<Arrow /></button>
        </div>
      </section>
    </main>
  );
}
