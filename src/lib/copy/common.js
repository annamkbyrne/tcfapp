// src/lib/copy/common.js: shared words used on every screen (v1.1).
// Keys are stable. Designers and builders reference keys, never strings.
// Arrows are NOT in any label. Render `arrow` in an aria-hidden span so screen readers say "Get my free score", not "right arrow".
// Template functions take plain strings or numbers and return a string.
// Retired in v1.1: Join free, newsletter, save banners and Try again, retake confirm, demo email notices.

export const brand = {
  name: "The Fanm Collective",
  wordmark: "FANM",
  wordmarkSub: "The Collective",
  tagline: "Nobody handed you the map. We're handing it down.",
  // Screen-reader-only text after the visible wordmark, so the link's name contains the visible text.
  homeSuffix: ", home",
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

// Header and the sticky mobile bar. Same words on every page.
export const nav = {
  resources: "Resources",
  menuButton: "Menu",
  // Menu items, in order.
  menu: {
    scorecard: "Scorecard",
    resources: "Resources",
    howItWorks: "How it works",
    pricing: "Pricing",
    faq: "FAQ",
  },
  // The mobile sticky bar. Hidden on /scorecard.
  stickyBar: "Get my free score",
  stickyBarLabel: "Get my free score",
};

// Page titles (document.title). The Resources title is fixed by the acceptance criteria.
export const titles = {
  landing: "The Fanm Collective",
  scorecard: "Funding-Ready Scorecard · The Fanm Collective",
  resources: "Verified programs · The Fanm Collective",
  partners: "Partner with Fanm · The Fanm Collective",
  notFound: "Page not found · The Fanm Collective",
};

// Buttons used in more than one place.
export const buttons = {
  getScore: "Get my free score",
  seeAllPrograms: "See all programs",
  seeProgramsIn: (county) => `See programs in ${county}`,
  becomeGiver: "Become a founding Giver",
  giftSeat: "Gift a seat",
  back: "Back",
  next: "Next",
  close: "Close",
  gotIt: "Got it",
  refreshNow: "Refresh now",
  goHome: "Go to the home page",
};

// Counties and coverage words, shared by the Scorecard, the programs list and the landing.
export const counties = {
  "miami-dade": "Miami-Dade",
  broward: "Broward",
  "palm-beach": "Palm Beach",
  other: "Somewhere else in Florida",
  statewide: "Across Florida",
  national: "Nationwide",
};

// Honest labels for anything invented. Real programs are never labelled SAMPLE.
export const sample = {
  badge: "SAMPLE",
  illustrative: "Illustrative",
  fictional: "Fictional",
  label: "SAMPLE: not real",
  banner: "SAMPLE data. Nothing marked SAMPLE is a real program, person or result.",
};

// What the page really does, in two words, on cards that describe the full app.
export const tags = {
  availableNow: "Available now",
  coming: "Coming in the full app",
};

// Paid buttons open a message, not a checkout. Nothing is stored in v1.1.
export const reserve = {
  title: "Reserve your spot",
  message: "Demo: reservations open soon. Nothing is charged or stored.",
  nextStep: "Want to get started now? Take the free score. It takes about two minutes.",
  primary: "Get my free score",
  close: "Close",
};

// One privacy line, used on Question 1, the county step, the results and the footer.
// "may save" stays true when a save fails (the save is silent).
export const privacy = {
  line: "Fanm may save your score, stage, plan, fixes and county for 12 months. We don't ask for your name or email, and nothing we save identifies you.",
  answersLine: "Your answers are used once to work out your score and a short list of programs. They aren't kept.",
};

// Notices that are not errors.
export const notices = {
  offlineBanner: "You're offline. Pages and the programs list still work. Links to other sites need internet.",
  backOnline: "You're back online.",
  updateReady: "A new version is ready.",
  updateAction: "Refresh now",
  installIos: "To install on iPhone, tap Share, then Add to Home Screen.",
  installAndroid: "To install on Android, open the browser menu and tap Install app.",
  installDismiss: "Not now",
};

export const loading = {
  page: "Loading the page",
};

// Error messages: say what happened and how to fix it. No "oops", no status codes.
export const errors = {
  notFound: "That page doesn't exist. Go to the home page to start over.",
  network: "Unable to load this page. Check your connection and try again.",
  generic: "Something went wrong. Wait a moment and try again.",
  page: "Something went wrong on this page. Go back to the home page and try again.",
};

export const links = {
  scamTipFtc: "How to spot a grant scam (FTC)",
  scamTipFtcHref: "https://consumer.ftc.gov/articles/government-grant-scams",
};

export const trust = {
  noPromise: "Fanm points you to real programs. Lenders and funders make every decision.",
  scamTip: "Real grants never ask you to pay a fee to apply.",
};

// HelpLine: the same place and the same words on every route (WCAG 3.2.6). It never opens a dialog.
// Branch 1 shows when at least one live free-advising program exists. Branch 2 shows otherwise.
export const help = {
  label: "Help",
  withAdvising: "Questions? Free one-on-one help is available from the Small Business Development Center and SCORE.",
  withAdvisingLink: "See free advising programs",
  // Link goes to /resources?type=program (or the advising value in the data).
  fallback: "Questions? Start with the FAQ.",
  fallbackLead: "Questions? Start with",
  fallbackLink: "the FAQ",
  // The full stop after the link, so the sentence ends with one when it is built from parts.
  fallbackEnd: ".",
  // Link goes to #faq on the landing page, and /#faq on other routes.
};

// Stat tiles. The year comes from content/stats.json.
export const statTile = {
  dataYear: "Data year",
  dataYearValue: (year) => `Data year: ${year}`,
  dataYearUnknown: "Data year: not stated by the source",
  sourceLink: (sourceName) => `Source: ${sourceName}`,
  verifiedOn: (date) => `Verified ${date}`,
  estimate: "Estimate",
};

export default {
  brand, a11y, nav, titles, buttons, counties, sample, tags, reserve, privacy, notices, loading, errors, links, trust, help, statTile,
};
