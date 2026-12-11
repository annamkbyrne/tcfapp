import { common } from '../lib/copy/index.js';
import { DEMO_MODE } from '../lib/demo.js';

/**
 * Visible, spoken SAMPLE tag for any invented person, number, quote, logo, date or count.
 * Sections made only of invented content hide themselves when VITE_DEMO_MODE is "false", so their labels go too.
 * Content that stays (the Monday Matches card, the sponsor price table) passes `always`, so it never loses its label.
 */
export function SampleLabel({ children = common.sample.badge, className = '', always = false }) {
  if (!DEMO_MODE && !always) return null;
  return <span className={`${DEMO_MODE ? 'sample-badge' : 'sample-note'} ${className}`.trim()}>{children}</span>;
}
