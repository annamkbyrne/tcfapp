import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { common, landing } from '../../lib/copy/index.js';
import { useDemo } from '../../components/DemoDialog.jsx';
import { HelpLine } from '../../components/HelpLine.jsx';
import { goJoin, jumpTo, isEmail } from './nav.js';

const H = landing.s01Header;
const NAV = [
  ['howItWorks', 'how-it-works'],
  ['whatYouGet', 'what-you-get'],
  ['pricing', 'pricing'],
  ['faq', 'faq'],
  ['partners', 'partners-investors'],
];

function NavLinks({ onNavigate }) {
  return NAV.map(([key, id]) => (
    <li key={key}>
      <a href={`#${id}`} onClick={(e) => { e.preventDefault(); if (onNavigate) onNavigate(() => jumpTo(id)); else jumpTo(id); }}>{H.links[key]}</a>
    </li>
  ));
}

export function Wordmark() {
  return (
    <Link to="/" className="brand">
      <span className="wordmark brand-mark">{common.brand.wordmark}</span>
      <span className="accent brand-sub">{common.brand.wordmarkSub.replace('The ', '')}</span>
    </Link>
  );
}

/** Section 1. Sticky glass header, with a modal menu below 1024px. */
export function Header() {
  const dlg = useRef(null);
  const after = useRef(null); // what to do once the menu has closed (focus must not be pulled back to the Menu button)
  const [open, setOpen] = useState(false);
  const leave = (fn) => { after.current = fn; setOpen(false); };

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    const mq = matchMedia('(min-width: 64rem)');
    const on = () => { if (mq.matches) setOpen(false); };
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  return (
    <header className="glass-header site-header">
      <div className="header-row">
        <Wordmark />
        <nav className="header-nav" aria-label={common.a11y.mainNavLabel}>
          <ul className="nav-list"><NavLinks /></ul>
        </nav>
        <div className="header-actions">
          <button type="button" className="btn btn-primary header-join" onClick={goJoin}>{H.joinFree}</button>
          <button type="button" className="btn btn-outline menu-button" aria-expanded={open} aria-controls="menu-panel" onClick={() => setOpen(true)}>
            {H.menuButton}
          </button>
        </div>
      </div>
      <dialog
        id="menu-panel"
        ref={dlg}
        className="glass-sheet menu-panel"
        aria-label={H.menuTitle}
        onClose={() => {
          setOpen(false);
          const fn = after.current;
          after.current = null;
          // The dialog has already returned focus to the Menu button; move it on after that has happened.
          if (fn) requestAnimationFrame(() => setTimeout(fn, 0));
        }}
        onClick={(e) => { if (e.target === dlg.current) setOpen(false); }}
      >
        <button type="button" className="btn btn-outline menu-close" autoFocus onClick={() => setOpen(false)}>{common.a11y.close}</button>
        <nav aria-label={common.a11y.mainNavLabel}>
          <ul className="menu-list"><NavLinks onNavigate={leave} /></ul>
        </nav>
        <button type="button" className="btn btn-primary" onClick={() => leave(goJoin)}>{H.joinFree}</button>
      </dialog>
    </header>
  );
}

/**
 * Mobile sticky "Join free" bar. Shows only after the hero form has scrolled away, hides again over the
 * closing CTA, and hides while the on-screen keyboard is open. It is last in the DOM and never first in Tab order.
 */
export function JoinBar() {
  const [heroIn, setHeroIn] = useState(true);
  const [closingIn, setClosingIn] = useState(false);
  const [keyboard, setKeyboard] = useState(false);

  useEffect(() => {
    document.body.setAttribute('data-has-bar', '');
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target.id === 'hero-form') setHeroIn(e.isIntersecting);
        if (e.target.id === 'closing-actions') setClosingIn(e.isIntersecting);
      }
    });
    for (const id of ['hero-form', 'closing-actions']) { const el = document.getElementById(id); if (el) io.observe(el); }
    const vv = window.visualViewport;
    const onResize = () => setKeyboard(vv ? window.innerHeight - vv.height > 150 : false);
    vv?.addEventListener('resize', onResize);
    return () => { io.disconnect(); vv?.removeEventListener('resize', onResize); document.body.removeAttribute('data-has-bar'); };
  }, []);

  const hidden = heroIn || closingIn || keyboard;
  return (
    <aside className="glass-bar" aria-label={common.nav.stickyBarLabel} data-hidden={hidden ? 'true' : 'false'}>
      <button type="button" className="btn btn-primary join-bar-button" onClick={goJoin}>{H.stickyBar}</button>
    </aside>
  );
}

/** Section 20. Footer with the newsletter (demo only) and links. */
export function Footer() {
  const F = landing.s20Footer;
  const { openDemo } = useDemo();
  const [err, setErr] = useState('');
  const field = useRef(null);
  const notBuilt = (e) => { e.preventDefault(); openDemo('generic'); };

  const submit = (e) => {
    e.preventDefault();
    if (!isEmail(field.current.value)) { setErr(common.errors.emailField); field.current.focus(); return; }
    setErr('');
    openDemo('newsletter');
  };

  const inside = [['how-it-works'], ['what-you-get'], ['pricing']];
  const collective = [null, 'giver', 'partners-investors'];
  return (
    <footer id="footer" className="section surface-ink site-footer" aria-label={common.a11y.footerNavLabel}>
      <div className="container">
        <form className="newsletter" noValidate onSubmit={submit}>
          <h2 id="footer-h">{F.newsletter.title} <span className="accent">{F.newsletter.titleAccent}</span></h2>
          <p>{F.newsletter.body}</p>
          <div className="field">
            <label htmlFor="news-email">{F.newsletter.emailLabel}</label>
            <div className="inline-form">
              <input ref={field} id="news-email" className="input" type="email" inputMode="email" autoComplete="email" placeholder={F.newsletter.emailPlaceholder}
                aria-invalid={err ? 'true' : undefined} aria-describedby={err ? 'news-err' : 'news-note'} />
              <button type="submit" className="btn btn-primary">{F.newsletter.cta}</button>
            </div>
            {err ? <p id="news-err" className="field-error"><span aria-hidden="true">!</span> {err}</p> : null}
            <p id="news-note" className="fine secondary">{F.newsletter.demoNote}</p>
          </div>
        </form>
        <div className="footer-cols">
          {Object.entries(F.columns).map(([key, col]) => (
            <nav key={key} aria-label={col.title}>
              <h3 className="label">{col.title}</h3>
              <ul className="plain-list">
                {col.links.map((text, i) => {
                  if (key === 'legal' && i === 0) return null; // no /privacy page in v1
                  if (key === 'inside') return <li key={text}><a href={`#${inside[i][0]}`} onClick={(e) => { e.preventDefault(); jumpTo(inside[i][0]); }}>{text}</a></li>;
                  if (key === 'collective' && collective[i] === 'partners-investors') return <li key={text}><a href="#partners-investors" onClick={(e) => { e.preventDefault(); jumpTo('partners-investors'); }}>{text}</a></li>;
                  const label = key === 'follow' ? F.socialLabel(text) : text;
                  return <li key={text}><a href="#footer" aria-label={label} onClick={notBuilt}>{text}</a></li>;
                })}
              </ul>
            </nav>
          ))}
        </div>
        <p className="fine secondary">{F.curationNote}</p>
        <HelpLine />
        <p className="fine">{F.copyright}</p>
      </div>
    </footer>
  );
}
