import { getStore } from '@netlify/blobs';
import { createScorecardHandler } from '../lib/scorecard-handler.mjs';

export default createScorecardHandler({ getStore: () => getStore('scorecards') });

// The rateLimit shape follows our `netlify-rate-limiting` skill and is UNVERIFIED against live Netlify docs.
// The first Deploy Preview must confirm that it deploys and that the 31st request in a minute returns 429.
// Netlify counts IPs itself, so we never see or store one.
export const config = {
  path: '/api/scorecard',
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
