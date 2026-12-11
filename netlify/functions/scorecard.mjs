import { getStore } from '@netlify/blobs';
import { createScorecardHandler } from '../lib/scorecard-handler.mjs';

export default createScorecardHandler({ getStore: () => getStore('scorecards') });

export const config = { path: '/api/scorecard' };
