// src/lib/copy/landing.js: the landing page at "/", one export per section, numbered 1-20 in PRD Part VII section 2 order.
// Accent words (the Playfair italic ones) are separate keys named `...Accent` so no markup lives in copy.
// Arrows are not in labels: render common.brand.arrow in an aria-hidden span.
// Every invented person, number, quote or logo carries a SAMPLE / illustrative / fictional label.
// Statistics are NOT written here. They are referenced by id and read from content/stats.json (source link + verified date).

// ---- Stat ids referenced on this page (confirm with content-curator) -------------------------------
// Section 5 (plan Decision): founders-one-in-six, grant-size-range, black-women-vc-share
// Section 18 (proposed ids, not yet confirmed): black-owned-firms-miami-dade,
//   black-women-owned-miami-dade-estimate, black-owned-employer-firms-miami-gain
export const statLabels = {
  source: "Source",
  verified: "Verified",
  sourceLink: (sourceName) => `Source: ${sourceName}`,
  verifiedOn: (date) => `Verified ${date}`,
  estimate: "Estimate",
};

// 1. Sticky header ---------------------------------------------------------------------------------
export const s01Header = {
  links: {
    howItWorks: "How it works",
    whatYouGet: "What you get",
    pricing: "Pricing",
    faq: "FAQ",
    partners: "Partners",
  },
  joinFree: "Join free",
  menuButton: "Menu",
  menuButtonOpenLabel: "Open menu",
  menuButtonCloseLabel: "Close menu",
  menuTitle: "Menu",
  stickyBar: "Join free",
};

// 2. Hero (Cocoa) ----------------------------------------------------------------------------------
export const s02Hero = {
  strip: {
    audience: "For Black women founders",
    counties: "Miami-Dade · Broward · Palm Beach",
    price: "Free to join",
  },
  wordmark: "FANM",
  wordmarkSub: "The Collective",
  // PRD Part VII headline, restored (product-lead ruling B1) until the user rules.
  // Fallback if the user rejects "get funded" as an outcome promise: "Everything you need to find funding."
  // The lint allows this exact sentence only.
  headline: "Everything you need to get funded.",
  headlineAccent: "in one place. period.",
  body: "Grants, loans and mentors in South Florida, matched to your business. A clear path to funding-ready. A circle of established founders who pass down what they know.",
  emailLabel: "Your email",
  emailPlaceholder: "you@yourbusiness.com",
  // The button goes to /scorecard. The email is held in memory only and fills in the Scorecard email step.
  emailHint: "Your email stays on this device. It fills in on the next screen.",
  cta: "Get my free matches",
  microcopy: "Free to start · No credit card · Founding rate for 100 early members",
  scorecardLink: "Take the free Funding-Ready Scorecard",
};

// 3. At a glance (Blush) ---------------------------------------------------------------------------
export const s03AtAGlance = {
  sectionLabel: "At a glance",
  opportunities: {
    eyebrow: "Open right now",
    count: "27", // SAMPLE count. Replace with the live count in the app.
    label: "South Florida opportunities",
    labelAccent: "this week",
    meta: "Grants, loans and programs · SAMPLE count",
    sampleNote: "SAMPLE count. The real number goes live in the app.",
  },
  clinic: {
    eyebrow: "Next funding clinic",
    // Placeholder date, labelled. No weekday: PRD says "Thu, Jan 8" but Jan 8, 2027 is a Friday. Flagged.
    when: "Jan 8 · 6 p.m.",
    sampleNote: "SAMPLE date. We'll confirm the real one.",
    body: "Live and online. Bring your questions and leave with your next step.",
    cta: "Save my seat",
  },
  scorecard: {
    eyebrow: "Not sure where to start?",
    primary: "Take the free Funding-Ready Scorecard",
    secondary: "See how it works",
  },
};

// 4. Ticker (Forest) -------------------------------------------------------------------------------
export const s04Ticker = {
  label: "Counties and funding types Fanm covers",
  items: ["Miami-Dade", "Broward", "Palm Beach", "Grants", "CDFI loans", "Microloans", "Mentors", "Free advisors"],
  // Motion over 5 seconds needs a pause control (WCAG 2.2.2).
  pause: "Pause scrolling",
  play: "Start scrolling",
};

// 5. Sound familiar? (Ink) -------------------------------------------------------------------------
export const s05SoundFamiliar = {
  eyebrow: "Sound familiar?",
  title: "Forty-one tabs. Zero next steps.",
  body: "Dead links, closed deadlines, listicles from 2021 and a course that sold you a list. Sound familiar?",
  toggleOff: "Make it make sense",
  toggleOn: "Hide the example",
  toggleRegionLabel: "Example of Monday Matches",
  pileLabel: "Illustration, not real listings",
  pile: [
    "Women's growth grant · 404 page not found",
    "Small biz fund · Closed Aug 31",
    "Top 50 grants for women (posted 2021)",
    "Eligibility: ??? Deadline: ???",
    "$2,500 \"grant-ready\" course · receipt",
  ],
  // What the toggle reveals. All invented: shown with a SAMPLE label.
  matchesCard: {
    sample: "SAMPLE · Monday Matches",
    title: "Your Monday Matches",
    items: [
      "CDFI microloan · Broward",
      "Free business advising · Miami-Dade",
      "Local pitch night · Palm Beach",
    ],
    nextStep: "Your next step: gather your last two business tax returns.",
    meta: "In the full app, each listing will show its deadline and when we last checked it.",
  },
  // Stats come from content/stats.json. Render the claim, the source link and the verified date by each one.
  // Ids match content/stats.json. grant-size-range has status "drop": the builder hides that tile.
  // No copy string states its number.
  statIds: ["founders-one-in-six", "grant-size-range", "black-women-employer-share"],
};

// 6. How it works (Paper) --------------------------------------------------------------------------
export const s06HowItWorks = {
  eyebrow: "How it works",
  title: "Three steps.",
  titleAccent: "zero guesswork.",
  body: "Most grant databases serve nonprofits. Fanm filters for for-profit businesses like yours, so you see programs you can apply for.",
  aiLine: "In the full app, AI does the searching and sorting. Real people verify every listing and review your package.",
  cta: "Get my free matches",
  steps: [
    {
      number: "01",
      title: "Tell us about",
      titleAccent: "your business",
      body: "Two minutes: your business type, stage, county, revenue and the one goal that matters right now.",
      meta: "2 minutes · Free",
    },
    {
      number: "02",
      title: "Get your matches,",
      titleAccent: "when we launch",
      body: "Grants, loans, mentors and programs matched to you, with who qualifies, the real deadline and the one next step that moves you forward.",
      meta: "Verified listings · Real deadlines",
    },
    {
      number: "03",
      title: "Move with",
      titleAccent: "your circle",
      body: "Your pod keeps you accountable. The monthly clinic helps you get funding-ready. Givers review your package before you submit.",
      meta: "Pods of 4 to 6 · Live clinic · Givers",
    },
  ],
};

// 7. Scorecard band (Terracotta) -------------------------------------------------------------------
export const s07ScorecardBand = {
  eyebrow: "Free · 2 minutes · 8 questions",
  title: "Are you funding-ready?",
  titleAccent: "find out in two minutes.",
  // PRD adds "sent straight to your inbox". v1 sends no email, so the promise is dropped. Flagged for product-lead.
  body: "Your score, your stage on the Fanm Path, the three things to fix first and the plan that fits you.",
  cta: "Get my free score",
  note: "No credit card. See your results on screen right away.",
};

// 8. Which one are you? (Paper) --------------------------------------------------------------------
export const s08WhichOne = {
  eyebrow: "Start here",
  title: "Which one",
  titleAccent: "are you?",
  builder: {
    label: "Builder",
    title: "I'm building",
    titleAccent: "my business",
    body: "Get matched to local funding and your next step. Weekly matches come with the full app.",
    cta: "Get my free matches",
  },
  giver: {
    label: "Giver",
    title: "I've been",
    titleAccent: "there",
    body: "Pass on what you know: office hours, a package review or one good introduction.",
    cta: "Become a founding Giver",
  },
  sponsor: {
    label: "Sponsor",
    title: "I want to",
    titleAccent: "invest in founders",
    body: "Fund seats, matches and pitch nights, and get results you can report.",
    cta: "See partner packages",
  },
};

// 9. What you get (Paper): six swipe cards ---------------------------------------------------------
export const s09WhatYouGet = {
  eyebrow: "What you get",
  title: "Everything you need.",
  titleAccent: "one membership.",
  swipeHint: "Swipe or use the buttons",
  regionLabel: "What you get: six cards",
  previous: "Previous card",
  next: "Next card",
  cardOf: (n, total) => `Card ${n} of ${total}`,
  cta: "Get my free matches",
  cards: [
    {
      numeral: "I",
      eyebrow: "Monday Matches",
      title: "Your week, sorted.",
      body: "Top matches with deadlines and your next step. Save, apply and track every opportunity from shortlist to funded.",
    },
    {
      numeral: "II",
      eyebrow: "The Feed",
      title: "Matched, not listed.",
      body: "Filtered to your business type, county, stage and revenue. In the full app, each listing carries a Fanm Verified mark, and you never pay to apply.",
    },
    {
      numeral: "III",
      eyebrow: "The Fanm Path",
      title: "Five clear stages.",
      body: "Idea, Launch, Loan-ready, Funded and Scale. One checklist at a time.",
    },
    {
      numeral: "IV",
      eyebrow: "Funding Clinic",
      title: "Funding-ready, with help.",
      body: "A funding assistant shows what's missing from your package. A live clinic each month answers your questions. Grant writing is a flat-fee add-on.",
    },
    {
      numeral: "V",
      eyebrow: "Ask & Give",
      title: "Ask. Give. Repeat.",
      body: "Post a specific need, like a loan package review. Established founders claim it. As you grow, you give too.",
    },
    {
      numeral: "VI",
      eyebrow: "Circles",
      title: "Small rooms, real accountability.",
      body: "Pods of 4 to 6 members, plus 6-month mastermind Circles led by established founders.",
    },
  ],
};

// 10. The Fanm Path (Blush): stages I-V as tabs ----------------------------------------------------
// Use "stages", never "chapters" (PRD copy rules).
export const s10Path = {
  eyebrow: "The Fanm Path",
  title: "Idea to funded,",
  titleAccent: "step by step.",
  hint: "Tap a stage",
  tablistLabel: "Stages of the Fanm Path",
  stageOf: (n) => `Stage ${n} of 5`,
  stages: [
    {
      numeral: "I",
      name: "Idea",
      tabLabel: "Stage I: Idea",
      headline: "lay the foundation.",
      body: "Make it official so lenders and funders can see a real business.",
      checklist: [
        "Register your business and get an EIN",
        "Open a business bank account",
        "Write down what you sell and who buys it",
      ],
    },
    {
      numeral: "II",
      name: "Launch",
      tabLabel: "Stage II: Launch",
      headline: "build the base.",
      body: "Steady sales and clean records come before any application.",
      checklist: [
        "Run every sale and expense through your business account",
        "Update your books every month",
        "Set a simple monthly sales goal",
      ],
    },
    {
      numeral: "III",
      name: "Loan-ready",
      tabLabel: "Stage III: Loan-ready",
      headline: "get your house in order.",
      body: "Lenders fund clean books and clear numbers. This stage gets you there.",
      checklist: [
        "Keep clean books for 6 to 12 months",
        "Know your credit and your cash flow",
        "Build your loan package with an advisor",
      ],
    },
    {
      numeral: "IV",
      name: "Funded",
      tabLabel: "Stage IV: Funded",
      headline: "apply with a plan.",
      body: "You know your number, what it buys and how it pays back. Now you apply to programs that fit.",
      checklist: [
        "Write down the amount, what it buys and how it pays back",
        "Apply to programs that fit your stage and county",
        "Raise from your village with a rewards crowdfunding plan",
      ],
    },
    {
      numeral: "V",
      name: "Scale",
      tabLabel: "Stage V: Scale",
      headline: "grow and give back.",
      body: "You're steady. Now you plan the next move and bring someone with you.",
      checklist: [
        "Plan your next round of funding",
        "Join a Circle for a 6-month mastermind",
        "Become a Giver and pass it on",
      ],
    },
  ],
};

// 11. Founding Giver spotlight (Oxblood): SAMPLE ---------------------------------------------------
export const s11GiverSpotlight = {
  eyebrow: "Founding Giver · Broward · 11 years in business",
  sampleBadge: "SAMPLE spotlight",
  quote: "Nobody handed me a loan package. I learned it the hard way, alone. Now I hand mine to every woman coming up behind me, so she doesn't have to.",
  name: "Simone Laurent",
  role: "Founder, Laurent Botanicals · Fort Lauderdale · Gives: loan package reviews and office hours",
  sampleNote: "SAMPLE: an invented person and business, shown for the demo.",
  photoAlt: "SAMPLE photo: a woman in a black dress sitting on rocks by the sea at dusk.",
  photoCredit: "Photo: Made by Pixels / Pexels",
  cta: "Become a founding Giver",
};

// 12. Sample stories (Paper) -----------------------------------------------------------------------
// Heading changed from "Real founders. real money moved." The figures are SAMPLE, so the heading must not say "real".
export const s12SampleStories = {
  eyebrow: "Sample stories",
  title: "What progress",
  titleAccent: "can look like.",
  sampleLabel: "SAMPLE stories and figures · illustrative · not real results",
  stats: [
    { value: "$212K", label: "SAMPLE: in grants and loans won" },
    { value: "143", label: "SAMPLE: applications submitted" },
    { value: "68", label: "SAMPLE: packages reviewed by Givers" },
    { value: "9 wks", label: "SAMPLE: average time to funding-ready" },
  ],
  sliderLabel: "Sample stories",
  previous: "Previous story",
  next: "Next story",
  dotLabel: (n, total) => `Show story ${n} of ${total}`,
  storyOf: (n, total) => `Story ${n} of ${total}`,
  // Autoplay is off. If the builder adds auto-advance, it needs a pause button.
  stories: [
    {
      sample: "SAMPLE",
      kicker: "CDFI loan",
      amount: "$15,000",
      caption: "SAMPLE: funded in 11 weeks · Loan-ready stage",
      quote: "I had forty tabs and no plan. Fanm gave me one next step a week, and a Giver tore my loan package apart before the bank ever saw it.",
      name: "Keisha M.",
      detail: "SAMPLE · Hair care brand · Miami Gardens",
      initials: "KM",
    },
    {
      sample: "SAMPLE",
      kicker: "Microloan",
      amount: "$5,000",
      caption: "SAMPLE: funded in 8 weeks · Launch stage",
      quote: "I kept my books in a shoebox. My pod walked me through a profit and loss statement, and the loan officer finally understood my numbers.",
      name: "Marisol R.",
      detail: "SAMPLE · Catering · Hialeah",
      initials: "MR",
    },
    {
      sample: "SAMPLE",
      kicker: "Local grant",
      amount: "$7,500",
      caption: "SAMPLE: awarded after 3 applications · Funded stage",
      quote: "My first two applications missed. The clinic showed me what was missing, and the third one landed.",
      name: "Dominique T.",
      detail: "SAMPLE · Graphic design studio · Fort Lauderdale",
      initials: "DT",
    },
    {
      sample: "SAMPLE",
      kicker: "Circle member",
      amount: "6 months",
      caption: "SAMPLE: one Circle cohort · Scale stage",
      quote: "I didn't need more tabs. I needed women a few steps ahead of me, and a room that kept me honest.",
      name: "Ayana B.",
      detail: "SAMPLE · Wellness studio · West Palm Beach",
      initials: "AB",
    },
  ],
};

// 13. Our partners (Bone): fictional SAMPLE logos --------------------------------------------------
// Heading changed from "Backed by institutions that bet on her", which claimed backing the logos can't show.
export const s13Partners = {
  eyebrow: "Our partners",
  title: "Partner logos,",
  titleAccent: "coming soon.",
  sampleLabel: "SAMPLE logos · fictional institutions for the demo only",
  note: "Real partner logos appear only with written permission.",
  listLabel: "Sample partner logos, all fictional",
  logos: [
    { name: "Meridian & Vale", tag: "National bank" },
    { name: "Hibiscus Community Bank", tag: "" },
    { name: "Kessler Ward Capital", tag: "" },
    { name: "Anchor & Ash", tag: "Community lending" },
    { name: "Tidewell", tag: "" },
    { name: "Coralline", tag: "Economic development fund" },
  ],
  logoAlt: (name) => `SAMPLE logo: ${name} (fictional)`,
  cta: "See partner packages",
};

// 14. Pricing (Paper) ------------------------------------------------------------------------------
// "Most chosen" badge removed: no data supports it.
export const s14Pricing = {
  eyebrow: "Pricing",
  title: "Start free.",
  titleAccent: "grow into the room.",
  switchLabel: "Billing period",
  monthly: "Monthly",
  annual: "Annual",
  trustLine: "Free to start · Cancel anytime · No pitching in our spaces",
  perDay: (cents) => `about ${cents}¢ a day`,
  founding: {
    title: "Funding-Ready in 90 Days",
    titleAccent: "$149 a year.",
    body: "Full Member access for 100 early members, about 41¢ a day, locked while you stay. If your package isn't complete in 90 days, we'll keep working with you at no extra cost. You just need to finish your checklist steps.",
    // The promise covers our work, never funding outcomes (PRD Part V).
    limit: "This promise covers our work. It never covers whether a funder says yes.",
    cta: "Reserve my founding spot",
  },
  ninetyDays: {
    label: "Your business in 90 days: what you'll work toward",
    items: ["Clean books", "A complete funding package", "One application submitted", "A pod that knows your numbers"],
    note: "Circles are separate. Founding Members are invited to new Circles first.",
  },
  free: {
    name: "Free",
    price: "$0",
    tagline: "For just looking.",
    features: [
      "In the full app: a Monday email with your top 3 matches",
      "Resource directory",
      "New listings 7 days after members",
      "3 funding-assistant questions a month",
      "Selected Learn guides and events",
    ],
    cta: "Join free",
  },
  member: {
    name: "Member",
    priceMonthly: "$29",
    unitMonthly: "a month",
    priceAnnual: "$249",
    unitAnnual: "a year",
    annualNote: "Save $99 a year. About 68¢ a day.",
    monthlyNote: "Or $249 a year, about 68¢ a day.",
    why: "Why $29, in the full app: local listings checked by people and a live clinic every month. You also get a pod that knows your numbers and Givers who answer your asks.",
    features: [
      "In the full app: all your Monday matches, first",
      "Full feed with deadline alerts",
      "Unlimited funding assistant",
      "Monthly live clinic",
      "Accountability pod (4 to 6 members)",
      "The Ask board and full library",
      "Grant writing: $750 standard, $1,500 complex",
    ],
    cta: "Reserve my Member seat",
  },
  circle: {
    name: "Circle",
    price: "$149",
    unit: "a month",
    tagline: "6-month cohort. Ready for the room.",
    features: [
      "Everything in Member",
      "Mastermind led by an established founder",
      "Small-group strategy sessions",
      "Priority package review",
      "Warm introductions through the Giver network",
      "Circle-only replay vault",
    ],
    cta: "Reserve my Circle spot",
  },
  fund: {
    eyebrow: "The Fanm Fund · Each one teach one",
    title: "Gift a founder's seat.",
    titleAccent: "$249 covers her whole year.",
    body: "Givers, companies, chambers and libraries buy Member seats. Each month we give them to founders on our waiting list.",
    note: "A gifted membership purchase · Not tax-deductible",
    cta: "Gift a seat",
  },
};

// 15. Calculator (Bone) ----------------------------------------------------------------------------
// Numbers come from code. These are labels and sentences only.
export const s15Calculator = {
  eyebrow: "Is it worth it?",
  title: "How much is doing it all alone",
  titleAccent: "costing you?",
  inputs: {
    applications: "Applications this year",
    hireWriter: "I'd hire a grant writer for them",
    mastermindMonths: "Months of mastermind or coaching",
    searchHours: "Hours a week hunting for funding",
    hourValue: "What your hour is worth",
  },
  // WCAG 2.5.7: every slider also has plus and minus buttons and a number box.
  increase: (label) => `Add one to ${label}`,
  decrease: (label) => `Take one from ${label}`,
  numberBoxLabel: (label) => `${label}, type a number`,
  ledger: {
    onYourOwn: "On your own",
    insideFanm: "Inside Fanm",
    grantWriters: (amount) => `Grant writers ${amount}`,
    masterminds: (amount) => `Masterminds ${amount}`,
    membership: (detail) => `Membership: ${detail}`,
    grantWriting: (detail) => `Grant writing: ${detail}`,
    quoteNote: "Flat fee, quoted per project at Member rates. Not in the total.",
  },
  searchTime: (amount) => `And your search hours this year are worth ${amount}`,
  searchTimeNote: "We don't claim how much time Fanm saves you. This line is only what your hours are worth.",
  difference: (amount) => `The difference: ${amount} this year`,
  assumptionsTitle: "How we calculated this",
  // The builder passes in the formatted numbers. The first two are assumptions the user can edit, not sourced facts.
  assumptions: (writerCost, mastermindMonth, addonFee) =>
    `These are assumptions you can change: a grant writer at ${writerCost} per proposal and a mastermind at ${mastermindMonth} a month. Fanm grant writing is ${addonFee} per standard application at Member rates.`,
  assumptionInputs: {
    writerCost: "Grant writer cost per proposal",
    mastermindMonth: "Mastermind cost per month",
  },
  errors: {
    clamp: (min, max) => `Enter a number from ${min} to ${max}.`,
    numbersOnly: "Numbers only. Enter digits, like 5 or 25.",
  },
  disclaimer: "These are estimates to help you think, not quotes.",
  // PRD: "Save my numbers and join free". v1 stores no calculator numbers, so the button goes to the free score. Flagged.
  cta: "Get my free score",
};

// 16. Why we built Fanm: the Letter (Blush) --------------------------------------------------------
// The first paragraph starts with a drop cap: the builder takes the first letter of paragraphs[0].
// THE FOUNDER MUST READ AND APPROVE THIS LETTER BEFORE IT SHIPS. It speaks in her voice, and Zora rebuilt it
// from the V3 screenshot because the PRD does not hold its text.
export const s16Letter = {
  eyebrow: "Why we built Fanm",
  title: "The money",
  titleAccent: "moved.",
  titleEnd: "We went and found it.",
  paragraphs: [
    "She's building with less. The lists she saved went stale, and the help that works is hard to afford.",
    "But the money didn't disappear. Much of it now comes through local loan funds, county programs, free advisors and corporate partners right here in Miami-Dade, Broward and Palm Beach. It's there, but it's scattered.",
    "So we're building a place that gathers it and shows you what fits. One next step at a time. And a circle of women who've already walked the road, passing down what they know.",
  ],
  signature: "The Fanm Collective",
  joinCta: "Join the Collective",
  giverCta: "Become a founding Giver",
};

// 17. FAQ (Paper): native <details>, 9 questions ---------------------------------------------------
export const s17Faq = {
  eyebrow: "Questions",
  title: "Ask us",
  titleAccent: "anything.",
  // "+" icon is decoration. The summary text is the label.
  items: [
    // Order follows PRD Part VII section 2, row 17.
    {
      id: "just-ai",
      q: "Is Fanm just AI?",
      a: "No. In the full app, AI helps us search and sort. Real people verify every listing, and Givers and advisors review packages.",
    },
    {
      id: "no-promise",
      // PRD wording restored (product-lead ruling B2). The lint allows a question and a denial like this one.
      q: "Does Fanm guarantee funding?",
      a: "No. Fanm doesn't guarantee funding. It points you to real programs and helps you get ready. Lenders and funders make every decision.",
    },
    {
      id: "ai-answers",
      q: "Can I rely on the AI's answers?",
      a: "It can make mistakes. It doesn't replace a lawyer, an accountant or a financial advisor. Check anything important with a person before you act on it.",
    },
    {
      id: "only-black-women",
      q: "Is Fanm only for Black women?",
      // Counsel-approved wording is still pending (PRD Part V #8). Flagged for product-lead.
      a: "Fanm is built for Black women founders and welcomes every founder who shares our values. No program here is restricted by race.",
    },
    {
      id: "listings",
      q: "How do you keep listings current?",
      a: "In the full app, each listing shows the date we last verified it. A listing drops off when its deadline passes or after 60 days without a check. On this page, each statistic shows its source and the date we checked it. Never pay to apply for a grant. Real grants don't charge application fees.",
      linkLabel: "How to spot a grant scam (FTC)",
      linkHref: "https://consumer.ftc.gov/articles/government-grant-scams",
    },
    {
      id: "change-plans",
      q: "Can I change plans?",
      // Plan-change rules are not in the PRD. Flagged for product-lead.
      a: "Yes. You can move between Free and Member when you like, and cancel anytime. Circles run as 6-month cohorts, so check the dates before you join one.",
    },
    {
      id: "founding-rate",
      q: "What does the Founding Member rate include?",
      a: "Full Member access for $149 a year, locked for as long as you stay a member. It also includes a 90-day plan, three live clinics and one Giver review of your package. Circles are separate. Founding Members are invited to new Circles first.",
    },
    {
      id: "grant-writing",
      q: "How does grant writing pricing work?",
      a: "Grant writing is a flat-fee add-on at Member rates. A standard application is $750. A complex project is $1,500. We never charge a percentage of your award. You need a readiness score of 50 or higher and a finished document checklist.",
    },
    {
      id: "partner",
      q: "How can my company partner or sponsor?",
      a: "Banks, companies and economic development groups can sponsor seats, matches and pitch nights. See the partner packages below, then tell us what you have in mind.",
      linkLabel: "See partner packages",
      linkHref: "#partners-investors",
    },
  ],
};

// 18. Partners & investors (Ink) -------------------------------------------------------------------
export const s18PartnersInvestors = {
  id: "partners-investors",
  eyebrow: "The opportunity · For partners and investors",
  title: "A market this big deserves",
  titleAccent: "its own home.",
  // No "tens of thousands": no source. The numbers below come from content/stats.json.
  body: "Black women are building businesses across South Florida. Small business funding also comes through local CDFIs, counties, banks and corporate programs. Fanm connects founders to those programs and keeps a community around them.",
  // Ids match content/stats.json. The estimate id has status "drop": the builder hides that tile.
  // The "3 counties" tile is a product fact, not a stat.
  statIds: [
    "miami-dade-black-owned-firms",
    "miami-dade-black-women-owned-estimate",
    "miami-black-employer-firms-gained",
  ],
  // Label overrides so the tile says what the source measured: metro area, employer firms.
  statTileLabels: {
    "miami-black-employer-firms-gained": "Black-owned employer firms gained in the Miami metro area, 2017 to 2023",
    "miami-dade-black-owned-firms": "Black-owned firms in Miami-Dade County",
  },
  countiesTile: { value: "3", label: "Counties at launch: Miami-Dade, Broward, Palm Beach" },
  blocks: {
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
      title: "AI-powered,",
      titleAccent: "human-verified",
      body: "AI agents curate, match and draft. People verify, review and mentor. That lets a small team support many founders.",
    },
    proof: {
      label: "The proof",
      title: "Results,",
      titleAccent: "published",
      body: "We plan to publish founders matched, applications submitted, dollars won and asks answered every quarter. Funders back what they can measure.",
    },
  },
  banner: {
    title: "Sponsor a Cohort.",
    body: "Put your capital in front of founders who are ready to use it. Every package includes quarterly results reports.",
    packagesLabel: "Sponsor packages",
    packages: [
      { name: "Chapter", price: "$7,500", body: "10 seats · a co-hosted networking night · a year-end report" },
      { name: "Cohort", price: "$15,000", body: "25 seats · a sponsor-named pitch night · quarterly reports" },
      { name: "Cohort + Match", price: "$25,000", body: "Cohort, plus a $10K pool to match what founders raise from their village, 1:1 up to $1,000" },
    ],
    // Prices are starting points being tested with partners (PRD Part V #4).
    priceNote: "Prices are starting points we're testing with partners.",
    note: "Single-county cohorts are available. Fanm never holds grant funds. Sponsors pay founders directly. Eligibility is business-based and open to every eligible member.",
    ctaPrimary: "Sponsor a cohort",
    ctaSecondary: "Request the investor deck",
  },
};

// 19. Closing CTA (Forest) -------------------------------------------------------------------------
export const s19Closing = {
  eyebrow: "Fanm Vanyan · Strong women, together",
  title: "You weren't meant to build",
  titleAccent: "alone.",
  // V3 added "then they're gone". Removed: it is false urgency (PRD hard rule).
  // Removed "get your first matches Monday": v1 sends no matches.
  body: "Join free and start with your score. The Founding rate is for 100 early members.",
  ctaPrimary: "Join free",
  ctaSecondary: "Become a founding Giver",
  trust: "Free to start · No credit card · Cancel anytime",
  partnerLink: "Partner or invest with us",
};

// 20. Footer (Ink) ---------------------------------------------------------------------------------
export const s20Footer = {
  newsletter: {
    title: "Get funding deadlines",
    titleAccent: "in your inbox.",
    body: "When we launch: South Florida deadlines and one next step, by email.",
    emailLabel: "Email",
    emailPlaceholder: "you@yourbusiness.com",
    cta: "Subscribe",
    demoNote: "Demo: we don't save emails yet. Take the free score to get started.",
  },
  columns: {
    inside: { title: "Inside", links: ["How it works", "What you get", "Pricing"] },
    collective: { title: "Collective", links: ["About", "Become a Giver", "Partners and investors"] },
    follow: { title: "Follow", links: ["Instagram", "LinkedIn", "TikTok"] },
    // No Legal column: v1 has no Privacy, Terms or Guidelines pages. The inline line below says what is saved.
  },
  privacyNote: "The Scorecard saves only your score, stage and county. Your name and email stay on your device.",
  // Link text that makes sense alone, for screen readers.
  socialLabel: (network) => `Fanm on ${network}`,
  copyright: "© 2026 The Fanm Collective · Nobody handed you the map. We're handing it down.",
  curationNote: "Fanm curates public resources and is not affiliated with or endorsed by the organizations it lists.",
};

export default {
  statLabels, s01Header, s02Hero, s03AtAGlance, s04Ticker, s05SoundFamiliar, s06HowItWorks, s07ScorecardBand,
  s08WhichOne, s09WhatYouGet, s10Path, s11GiverSpotlight, s12SampleStories, s13Partners, s14Pricing,
  s15Calculator, s16Letter, s17Faq, s18PartnersInvestors, s19Closing, s20Footer,
};
