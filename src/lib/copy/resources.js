// src/lib/copy/resources.js: the verified programs list at /resources (new in v1.1).
// Only the program's own words (name, provider, amount, eligibility, deadline) come from content/resources.json.
// Every label here is Fanm's. Real programs are never labelled SAMPLE.
// Nothing here says she qualifies, is eligible or is matched. The list says where to look.

export const page = {
  // document.title lives in common.titles.resources.
  title: "Verified programs for South Florida founders",
  // Two sentences at most (AC-RES-1.1). The first is the thin-data line from the product ruling.
  intro: "A short list we've checked. We add more as we verify them.",
  // The count and oldest check date are computed from the data, never typed.
  summary: (n, date) => `${n} programs checked. Oldest check: ${date}.`,
  // Visible without opening anything (AC-RES-1.3).
  disclaimer: "Fanm doesn't run these programs. A listing isn't a promise of a result. None of these programs charge a fee to apply. Confirm the details with the provider.",
  // Shown when the page was opened with a filter, for example from the Scorecard results.
  showing: (stage, county) => `Showing programs for ${stage} in ${county}.`,
  showingStage: (stage) => `Showing programs for ${stage}.`,
  showingCounty: (county) => `Showing programs for ${county}.`,
  takeScorecard: "Not sure where you stand?",
  takeScorecardLink: "Get my free score",
};

// Filters. Each control shows only when choosing one of its options would change the list (product ruling 8).
export const filters = {
  legend: "Filter programs",
  stage: "Stage",
  county: "County",
  type: "Type",
  allStages: "All stages",
  allCounties: "All counties",
  allTypes: "All types",
  reset: "Reset filters",
};

// Count line. Spoken politely when it changes (role="status").
export const count = {
  programs: (n) => (n === 1 ? "1 program" : `${n} programs`),
  live: (n) => (n === 1 ? "Showing 1 program." : `Showing ${n} programs.`),
  liveZero: "Showing 0 programs.",
};

// Type labels, by the raw type in the data.
export const types = {
  advising: "Free advising",
  program: "Program or training",
  grant: "Grant",
  loan: "Loan",
  microloan: "Microloan",
  pitch: "Pitch event",
  event: "Event",
  accelerator: "Accelerator",
};

// Groups for the Type filter. help = advising + program, loan = loan + microloan, pitch = pitch + event.
export const typeGroups = {
  help: "Free advising and programs",
  grant: "Grants",
  loan: "Loans and microloans",
  pitch: "Pitch events and events",
};

// The card. Eligibility is shown in the provider's own words.
export const card = {
  provider: (name) => `Run by ${name}`,
  costLabel: "Cost",
  costFree: "Free",
  amountLabel: "Amount",
  amountNone: "Amount varies",
  eligibilityLabel: "In the provider's words",
  deadlineLabel: "Deadline",
  rolling: "Rolling",
  checked: (date) => `Checked ${date}`,
  checkedBy: (who) => `Checked by ${who}`,
  // Use this for every program: it reads well as "Checked by the Fanm Collective team".
  checkedByTeam: "Checked by the Fanm Collective team",
  // The one outward link. No other link, no tracking.
  visit: (provider) => `Go to ${provider}'s official site`,
  opensNewTab: "(opens in a new tab)",
  offlineHint: "Needs internet",
  // Long eligibility text is shortened with the full text one tap away.
  showFull: "Show the full text",
  showLess: "Show less",
  // Chips describe tags on the program, not her eligibility. Text, not colour alone.
  fits: (stage, county) => `Fits ${stage} · ${county}`,
  fitsStage: (stage) => `Fits ${stage}`,
  availableNow: "Available now",
  // Says only what the screen found: no application fee is listed. Lenders set other fees.
  noFeeToApply: "No application fee listed on the official site. Ask about other fees.",
};

// Freshness (60 days). In text, not only colour.
export const stale = {
  notice: (date) => `Last checked ${date}. Confirm with the provider before you rely on it.`,
};

// Empty state (filters match nothing). Always a way out.
export const empty = {
  title: "No programs match these filters.",
  body: "Try All counties or All types. Free advising is open to most founders, so it's listed below.",
  reset: "Reset filters",
  openToAny: "Open to founders in any county",
};

// Offline. The list and filters work without internet. Outward links need it.
export const offline = {
  banner: "You're offline. This list works without internet, but the links to other sites need it.",
};

// Error boundary. Never a stack trace.
export const errors = {
  boundary: "This page didn't load. Go to the home page and try again.",
  boundaryLink: "Go to the home page",
};

// "How we check programs": collapsed by default.
export const howWeCheck = {
  summary: "How we check programs",
  items: [
    "We find each program on its official site.",
    "We list only programs that don't charge a fee to apply.",
    "Each card shows the date we checked it. After 60 days, the card says so.",
    "We never pick or hide programs by race.",
    "Fanm doesn't run these programs, and a listing isn't a promise of a result.",
  ],
};

// Never pay to apply (FTC). Link text makes sense alone.
export const neverPay = {
  title: "Never pay to apply",
  body: "Real grants and loans don't charge you to apply. If someone asks for a fee to release money, or to sell you a list of grants, walk away.",
  sbaNote: "The SBA doesn't give grants to start a business.",
  linkLabel: "How to spot a grant scam (FTC)",
  linkHref: "https://consumer.ftc.gov/articles/government-grant-scams",
};

export default { page, filters, count, types, typeGroups, card, stale, empty, offline, errors, howWeCheck, neverPay };
