// src/lib/copy/partners.js: /partners, for sponsors, investors and Givers (moved off the landing page in v1.1).
// Linked only from the footer row "Partner with Fanm".
// Statistics are NOT written here. They are referenced by id and read from content/stats.json (source link + verified date).
// Invented items (the sponsor packages) carry an "Illustrative" label in the same card.
// Both buttons open the message-only dialog. No form, no input, no payment.

export const page = {
  eyebrow: "The opportunity · For partners and investors",
  title: "A market this big deserves",
  titleAccent: "its own home.",
  body: "Black women are building businesses across South Florida. Small business funding also comes through local CDFIs, counties, banks and corporate programs. Fanm connects founders to those programs and keeps a community around them.",
  // Ids match content/stats.json. A stat marked "drop" is not rendered.
  statIds: ["miami-dade-black-owned-firms", "miami-black-employer-firms-gained"],
  statTileLabels: {
    "miami-black-employer-firms-gained": "Black-owned employer firms gained in the Miami metro area, 2017 to 2023",
    "miami-dade-black-owned-firms": "Black-owned firms in Miami-Dade County",
  },
  countiesTile: { value: "3", label: "Counties at launch: Miami-Dade, Broward, Palm Beach" },
};

export const blocks = {
  model: {
    label: "The model",
    title: "Recurring revenue",
    titleAccent: "from day one",
    body: "Free to Member at $29 a month to Circle at $149 a month, plus flat-fee grant writing and sponsor-funded programs.",
  },
  flywheel: {
    label: "The flywheel",
    title: "Builders",
    titleAccent: "become Givers",
    body: "Every founder who grows strengthens the circle for the next one. The community gets more useful as it grows.",
  },
  math: {
    label: "The math",
    title: "1,000 members is about",
    titleAccent: "$29K a month",
    body: "1,000 Members at $29 a month. A projection, not a promise.",
  },
  engine: {
    label: "The engine",
    title: "AI-assisted,",
    titleAccent: "human-checked",
    body: "AI tools help us research programs. People check each one against its official site before it goes on the list.",
  },
  proof: {
    label: "The proof",
    title: "Results,",
    titleAccent: "published",
    body: "We'll publish our results every quarter, so funders can see what's working.",
  },
};

// The illustrative packages. Hidden when VITE_DEMO_MODE is "false".
export const packages = {
  title: "Sponsor a Cohort.",
  body: "Put your capital in front of founders who are ready to use it. Every package includes quarterly results reports.",
  listLabel: "Sponsor packages",
  illustrativeTag: "Illustrative",
  illustrativeNote: "Illustrative packages and prices. They are starting points we're testing with partners, not a real offer.",
  items: [
    { name: "Chapter", price: "$7,500", body: "10 seats · a co-hosted networking night · a year-end report" },
    { name: "Cohort", price: "$15,000", body: "25 seats · a sponsor-named pitch night · quarterly reports" },
    { name: "Cohort + Match", price: "$25,000", body: "Cohort, plus a $10K pool to match what founders raise from their village, 1:1 up to $1,000" },
  ],
  note: "Single-county cohorts are available. Fanm never holds grant funds. Sponsors pay founders directly. Eligibility is business-based and open to every eligible member.",
  // Opens the message-only dialog.
  ctaPrimary: "Sponsor a cohort",
  ctaSecondary: "Request the investor deck",
};

export const givers = {
  eyebrow: "For Givers",
  title: "Pass on",
  titleAccent: "what you know.",
  body: "Give office hours, a package review or one good introduction to a founder coming up behind you.",
  cta: "Become a founding Giver",
};

export const gift = {
  eyebrow: "The Fanm Fund · Each one teach one",
  title: "Gift a founder's seat.",
  titleAccent: "$249 covers her whole year.",
  body: "Givers, companies, chambers and libraries buy Member seats. Each month we give them to founders on our waiting list.",
  note: "A gifted membership purchase · Not tax-deductible",
  cta: "Gift a seat",
};

export default { page, blocks, packages, givers, gift };
