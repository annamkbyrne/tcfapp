import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { common, landing } from '../lib/copy/index.js';
import { HelpLine } from './HelpLine.jsx';

export function Wordmark() {
  return (
    <Link to="/" className="brand">
      <span className="wordmark brand-mark">{common.brand.wordmark}</span>
      <span className="accent brand-sub">{common.brand.wordmarkSub.replace('The ', '')}</span>
      <span className="sr-only">{common.brand.homeSuffix}</span>
    </Link>
  );
}

// Menu items, in order. The first two are pages; the rest are sections of the landing page.
const MENU = [
  ['scorecard', { pathname: '/scorecard' }],
  ['resources', { pathname: '/resources' }],
  ['howItWorks', { pathname: '/', hash: '#how-it-works' }],
  ['pricing', { pathname: '/', hash: '#pricing' }],
  ['faq', { pathname: '/', hash: '#faq' }],
];

/** Sticky glass header: wordmark, Resources, and a Menu button that opens a sheet. */
export function Header() {
  const dlg = useRef(null);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="glass-header site-header">
      <div className="header-row">
        <Wordmark />
        <nav className="header-nav" aria-label={common.a11y.mainNavLabel}>
          <Link to="/resources" className="header-link" aria-current={pathname === '/resources' ? 'page' : undefined}>{common.nav.resources}</Link>
          <button type="button" className="btn btn-outline menu-button" aria-haspopup="dialog" aria-expanded={open} aria-controls="menu-panel" onClick={() => setOpen(true)}>
            {common.nav.menuButton}
          </button>
        </nav>
      </div>
      <dialog
        id="menu-panel"
        ref={dlg}
        className="glass-sheet menu-panel"
        data-placement="bottom"
        aria-label={common.a11y.menuTitle}
        onClose={() => setOpen(false)}
        onClick={(e) => { if (e.target === dlg.current) setOpen(false); }}
      >
        <button type="button" className="btn btn-outline menu-close" autoFocus onClick={() => setOpen(false)}>{common.a11y.close}</button>
        <nav aria-label={common.a11y.menuTitle}>
          <ul className="menu-list">
            {MENU.map(([key, to]) => (
              <li key={key}><Link to={to} onClick={() => setOpen(false)}>{common.nav.menu[key]}</Link></li>
            ))}
          </ul>
        </nav>
      </dialog>
    </header>
  );
}

/**
 * Mobile sticky bar: "Get my free score" goes to /scorecard. It hides while the page's own Scorecard button
 * is in view (hero and closing), and while the on-screen keyboard is open. It is not rendered on /scorecard.
 */
export function JoinBar() {
  const { pathname } = useLocation();
  const [covered, setCovered] = useState(0);
  const [keyboard, setKeyboard] = useState(false);

  useEffect(() => {
    document.body.setAttribute('data-has-bar', '');
    const seen = new Set();
    // Initial state: hidden at once if the page's own button is already on screen (the observer reports a beat later).
    for (const id of ['hero-actions', 'closing-actions']) {
      const el = document.getElementById(id);
      const r = el?.getBoundingClientRect();
      if (r && r.bottom > 0 && r.top < window.innerHeight) seen.add(el);
    }
    setCovered(seen.size);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); }
      setCovered(seen.size);
    });
    for (const id of ['hero-actions', 'closing-actions']) { const el = document.getElementById(id); if (el) io.observe(el); }
    const vv = window.visualViewport;
    const onResize = () => setKeyboard(vv ? window.innerHeight - vv.height > 150 : false);
    vv?.addEventListener('resize', onResize);
    return () => { io.disconnect(); vv?.removeEventListener('resize', onResize); document.body.removeAttribute('data-has-bar'); };
  }, [pathname]);

  const hidden = covered > 0 || keyboard;
  return (
    <aside className="glass-bar" aria-label={common.nav.stickyBarLabel} data-hidden={hidden ? 'true' : 'false'}>
      <Link to="/scorecard" className="btn btn-primary join-bar-button">{common.nav.stickyBar}</Link>
    </aside>
  );
}

/** Footer: four links, the privacy note, the curation note, the help line and the copyright. No form. */
export function Footer() {
  const F = landing.s09Footer;
  return (
    <footer id="footer" className="section surface-ink site-footer">
      <div className="container">
        <nav aria-label={F.linksLabel}>
          <ul className="plain-list footer-links">
            <li><Link to="/scorecard">{F.links.scorecard}</Link></li>
            <li><Link to="/resources">{F.links.resources}</Link></li>
            <li><Link to={{ pathname: '/', hash: '#faq' }}>{F.links.faq}</Link></li>
            <li><Link to="/partners">{F.links.partners}</Link></li>
          </ul>
        </nav>
        <p className="fine secondary">{F.privacyNote}</p>
        <p className="fine secondary">{F.curationNote}</p>
        <HelpLine />
        <p className="fine">{F.copyright}</p>
      </div>
    </footer>
  );
}
