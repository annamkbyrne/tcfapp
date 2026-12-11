// src/lib/copy/landing.js — copy for the landing screen. Sentence case; verbs on buttons.
export default {
  hero: {
    eyebrow: 'For Black women building for-profit businesses in South Florida',
    title: 'Find funding you can actually apply for',
    body: 'Answer 8 short questions. See where your business stands and the three fixes that move it furthest.',
    cta: 'Start the Scorecard',
    ctaHint: 'About 3 minutes. No account needed.',
  },
  trust: {
    noPromise: 'Fanm points you to real programs. The lender or funder makes every decision.',
    scamTip: 'Real government grants never ask for a fee. The full federal list is free at grants.gov.',
    scamLink: 'How to spot a grant scam (FTC)',
  },
  demo: {
    banner: 'SAMPLE data. Nothing here is a real program or a real person.',
    statCard: (v) => `SAMPLE: ${v} matches this month`,
  },
  errors: {
    network: "Unable to load funding programs. Check your connection and try again.",
    email: 'Enter an email like name@example.com.',
  },
  empty: {
    noMatches: 'No matches yet. Finish your profile to see programs that fit.',
    noMatchesCta: 'Finish profile',
  },
};
