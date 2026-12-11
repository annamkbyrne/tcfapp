import { common } from '../lib/copy/index.js';

/** Decorative arrow. Never part of a label, so screen readers say "Get my free matches", not "right arrow". */
export function Arrow({ down = false }) {
  return <span aria-hidden="true"> {down ? common.brand.arrowDown : common.brand.arrow}</span>;
}
