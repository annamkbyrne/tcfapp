// src/lib/copy/common.js: shared words used on every screen.
// Keys are stable. Designers and builders reference keys, never strings.
// Arrows are NOT in any label. Render `arrow` in an aria-hidden span so screen readers say "Get my free matches", not "right arrow".
// Template functions take plain strings or numbers and return a string.

export const brand = {
  name: "The Fanm Collective",
  wordmark: "FANM",
  wordmarkSub: "The Collective",
  tagline: "Nobody handed you the map. We're handing it down.",
  homeLinkLabel: "The Fanm Collective, home",
  arrow: "→",
  arrowDown: "↓",
};

export const a11y = {
  skipToContent: "Skip to main content",
  mainNavLabel: "Main",
  footerNavLabel: "Footer",
  openMenu: "Open menu",
  closeMenu: "Close menu",
  menuTitle: "Menu",
  opensDialog: "Opens a dialog",
  opensNewTab: "Opens in a new tab",
  required: "Required",
  optional: "Optional",
  loading: "Loading",
  close: "Close",
};

// Header links and the sticky mobile bar. Same order on every page (WCAG 3.2.6).
export const nav = {
  howItWorks: "How it works",
  whatYouGet: "What you get",
  pricing: "Pricing",
  faq: "FAQ",
  partners: "Partners",
  joinFree: "Join free",
  stickyBarLabel: "Join Fanm free",
};

// Buttons used in more than one place.
export const buttons = {
  getMatches: "Get my free matches",
  getScore: "Get my free score",
  startScorecard: "Start my scorecard",
  becomeGiver: "Become a founding Giver",
  seePartnerPackages: "See partner packages",
  joinFree: "Join free",
  tryAgain: "Try again",
  back: "Back",
  next: "Next",
  previous: "Previous",
  close: "Close",
  gotIt: "Got it",
  refreshNow: "Refresh now",
  goHome: "Go to the home page",
};

// Honest labels for anything invented. Required wherever demo data shows (PRD hard rule).
export const sample = {
  badge: "SAMPLE",
  illustrative: "Illustrative",
  fictional: "Fictional",
  // Visible and spoken. Use on every invented person, number, quote or logo.
  label: "SAMPLE: not real",
  banner: "SAMPLE data. Nothing marked SAMPLE is a real program, person or result.",
};

// Paid buttons open a message, not a checkout. Nothing is stored in v1 (plan Decision 6).
export const reserve = {
  title: "Reservations open soon",
  message: "Demo: reservations open soon. Nothing is charged or stored.",
  nextStep: "Want to get started now? Take the free score. It takes about two minutes.",
  primary: "Get my free score",
  close: "Close",
};

// Notices that are not errors.
export const notices = {
  noEmailSent: "Demo: no email is actually sent.",
  // Newsletter only. The hero email goes to /scorecard and shows no demo note.
  emailNotSaved: "Demo: we don't save emails yet. Take the free score to get started.",
  savedOk: "Your score and county are saved. Your name and email stay on this device.",
  offlineBanner: "You're offline. You can still read this page and take the Scorecard.",
  backOnline: "You're back online.",
  updateReady: "A new version is ready.",
  updateAction: "Refresh now",
  installIos: "To install on iPhone, tap Share, then Add to Home Screen.",
  installAndroid: "To install on Android, open the browser menu and tap Install app.",
  installDismiss: "Not now",
};

export const loading = {
  page: "Loading the page",
  saving: "Saving your results",
  results: "Working out your score",
};

export const empty = {
  noStage: "Choose a stage to see its checklist.",
  noStories: "No stories to show yet. Check back soon.",
};

// Error messages: say what happened and how to fix it. No "oops", no status codes.
export const errors = {
  notFound: "That page doesn't exist. Go to the home page to start over.",
  network: "Unable to load this page. Check your connection and try again.",
  generic: "Something went wrong. Wait a moment and try again.",
  emailField: "That email doesn't look right. Enter one like name@example.com.",
  hostedDemo: "Demo: this button doesn't send anything yet. Open the free score to get started.",
};

export const links = {
  terms: "Terms",
  guidelines: "Community guidelines",
  scamTipFtc: "How to spot a grant scam (FTC)",
  scamTipFtcHref: "https://consumer.ftc.gov/articles/government-grant-scams",
};

// Consistent help (WCAG 3.2.6): same words, same place, in the footer of every page.
// No real address exists yet, so this points to a clinic and a demo message instead.
export const help = {
  label: "Help",
  line: "Questions? Ask at a funding clinic. The date is a SAMPLE for now.",
  trigger: "How to ask a question",
  demoMessage: "Demo: email help opens soon. Nothing is stored.",
};

// Stat tiles. The year comes from content/stats.json.
export const statTile = {
  dataYear: "Data year",
  dataYearValue: (year) => `Data year: ${year}`,
  dataYearUnknown: "Data year: not stated by the source",
};

export const trust = {
  noPromise: "Fanm points you to real programs. Lenders and funders make every decision.",
  scamTip: "Real grants never ask you to pay a fee to apply.",
};

export default { brand, a11y, nav, buttons, sample, reserve, notices, loading, empty, errors, links, help, statTile, trust };
