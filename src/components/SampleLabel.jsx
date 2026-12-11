import { common } from '../lib/copy/index.js';
import { DEMO_MODE } from '../lib/demo.js';

/** Visible, spoken SAMPLE tag for any invented person, number, quote, logo, date or count. */
export function SampleLabel({ children = common.sample.badge, className = '' }) {
  if (!DEMO_MODE) return null;
  return <span className={`sample-badge ${className}`.trim()}>{children}</span>;
}
