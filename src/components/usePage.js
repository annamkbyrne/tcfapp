import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Per-route page behaviour: set document.title, then move focus. With a #hash it scrolls to that section and focuses
 * its heading (the Menu and footer "FAQ" links); otherwise it goes to the top and focuses the h1, so screen-reader
 * and keyboard users start at the new page, not on a link that no longer exists.
 */
let firstLoad = true; // the first page of a visit starts at the top with the skip link first in Tab order: no focus move

export function usePage(title) {
  const { pathname, hash } = useLocation();
  useEffect(() => { document.title = title; }, [title]);
  useEffect(() => {
    const initial = firstLoad;
    firstLoad = false;
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (initial && !target) return;
    if (target) {
      const h = target.querySelector('h2, h1') ?? target;
      if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
      target.scrollIntoView();
      h.focus({ preventScroll: true });
      return;
    }
    window.scrollTo(0, 0);
    const h1 = document.querySelector('main h1');
    if (h1) { if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
  }, [pathname, hash]); // not the search string: changing a filter must not move focus
}
