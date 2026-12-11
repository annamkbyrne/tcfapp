// In-page navigation helpers. Scrolling follows the CSS scroll-behavior (off under reduced motion).

/** Scroll to a section, move focus to its heading, and update the hash. */
export function jumpTo(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView();
  const h = el.querySelector('h2, h1');
  if (h) {
    h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
  }
  history.replaceState(null, '', `#${id}`);
}

/** Every "Join free" and "Get my free matches" button lands here: the hero email field. */
export function goJoin() {
  const f = document.getElementById('hero-email');
  if (!f) return;
  f.scrollIntoView({ block: 'center' });
  f.focus({ preventScroll: true });
}

export const isEmail = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v).trim());
