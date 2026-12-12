// src/lib/copy/landing.js: the landing page at "/" (v1.1). Nine sections, one export each, in this order:
// 1 Hero (with the proof strip), 2 How it works, 3 Verified programs, 4 What you get and the Fanm Path,
// 5 Pricing, 6 FAQ, 7 The Letter, 8 Closing, 9 Footer. The sticky header is `header`.
// Accent words (the Playfair italic ones) are separate keys named `...Accent` so no markup lives in copy.
// Arrows are not in labels: render common.brand.arrow in an aria-hidden span.
// Statistics are NOT written here. They are referenced by id and read from content/stats.json (source link + verified date).
// The program count and the oldest check date are computed from content/resources.json, never typed here.
// Cut in v1.1: ticker, Sound familiar section, Monday Matches card, calculator, stories, Giver spotlight, partner logos,
// newsletter, Join free, "Which one are you?", swipe cards and Path tabs. Sponsor and Giver material is in partners.js.

export const statLabels = {
  source: "Source",
  verified: "Verified",
  sourceLink: (sourceName) => `Source: ${sourceName}`,
  verifiedOn: (date) => `Verified ${date}`,
  estimate: "Estimate",
};

// Sticky header. Partners is not here: it is a footer link only.
export const header = {
  resources: "Resources",
  menuButton: "Menu",
  menuButtonOpenLabel: "Open menu",
  menuButtonCloseLabel: "Close menu",
  menuTitle: "Menu",
  stickyBar: "Get my free score",
};

// 1. Hero (Cocoa) ----------------------------------------------------------------------------------
export const s01Hero = {
  strip: {
    audience: "For Black women founders",
    counties: "Miami-Dade · Broward · Palm Beach",
    price: "Free to start",
  },
  wordmark: "FANM",
  wordmarkSub: "The Collective",
  // Founder decision (docs/decisions.md, 2026-12-11): this headline stays.
  headline: "Everything you need to get funded.",
  headlineAccent: "in one place. period.",
  body: "Grants, loans and free advising in South Florida, checked and in one place. A clear path to funding-ready. A circle of established founders who pass down what they know.",
  // One short sentence for the pain, then the sourced stats.
  pain: "Forty-one tabs. Zero next steps.",
  painBody: "Dead links, closed deadlines and lists from 2021. We keep a short list of programs we've checked.",
  // One primary button and one plain text link. No email field.
  ctaPrimary: "Get my free score",
  resourcesLink: "Browse verified programs",
  // What is true now: free, no account, nothing personal asked. The Scorecard has 9 quick questions.
  microcopy: "Free · No account · 9 quick questions · No credit card",
  // Proof strip: ids from content/stats.json. A stat marked "drop" is not rendered.
  proofLabel: "Facts, with sources",
  statIds: ["founders-one-in-six", "black-women-employer-share"],
};

// 2. How it works (Paper) --------------------------------------------------------------------------
export const s02HowItWorks = {
  eyebrow: "How it works",
  title: "Three steps.",
  titleAccent: "zero guesswork.",
  body: "Most grant databases serve nonprofits. Fanm filters for for-profit businesses like yours, so you see programs you can apply for.",
  // Accurate to this version: no AI answers her, and no person reviews her package yet.
  checkLine: "We check each program against its official site and show the date we checked it.",
  steps: [
    {
      number: "01",
      title: "Take the",
      titleAccent: "Scorecard",
      body: "Nine quick questions about your business and your county. It takes about two minutes.",
      meta: "2 minutes · Free · No account",
      cta: "Get my free score",
    },
    {
      number: "02",
      title: "See your score and",
      titleAccent: "three fixes",
      body: "You get your stage on the Fanm Path and the three things to work on first.",
      meta: "Stage · Score · 3 fixes",
    },
    {
      number: "03",
      title: "Look at programs",
      titleAccent: "near you",
      body: "Browse programs we've checked, from free advising to loans. Each one shows who runs it, what it costs and when we checked it.",
      meta: "Checked programs · Official links",
    },
  ],
};

// 3. Verified programs (Bone) ----------------------------------------------------------------------
// The count and the oldest date come from content/resources.json at build time. No SAMPLE label: the data is real.
export const s03VerifiedPrograms = {
  eyebrow: "Verified programs",
  title: "Programs we've checked,",
  titleAccent: "close to home.",
  // n = number of live programs, date = oldest check date.
  summary: (n, date) => `${n} programs checked for South Florida founders. Oldest check: ${date}.`,
  note: "Fanm doesn't run these programs. A listing isn't a promise of a result.",
  countyLabel: "See programs in your county",
  counties: {
    "miami-dade": "See programs in Miami-Dade",
    broward: "See programs in Broward",
    "palm-beach": "See programs in Palm Beach",
  },
  allLink: "Browse all verified programs",
};

// 4. What you get and the Fanm Path (Paper, then Blush) --------------------------------------------
// Six items, each tagged. Tag text: common.tags.availableNow or common.tags.coming.
// Only the Scorecard, the programs list and the Path checklists are "available" today.
export const s04WhatYouGet = {
  eyebrow: "What you get",
  title: "Everything you need.",
  titleAccent: "one membership.",
  listLabel: "What you get",
  // `status` is "available" or "coming". The builder shows the matching tag from common.tags.
  items: [
    {
      id: "scorecard",
      status: "available",
      eyebrow: "The Scorecard",
      title: "Know where you stand.",
      body: "Nine quick questions give you a score, your stage and three things to fix first.",
    },
    {
      id: "programs",
      status: "available",
      eyebrow: "Verified programs",
      title: "Programs we've checked.",
      body: "Free advising, loans and more in your county. Each one links to its official site, and you never pay to apply.",
    },
    {
      id: "path",
      status: "available",
      eyebrow: "The Fanm Path",
      title: "Five clear stages.",
      body: "Idea, Launch, Loan-ready, Ready to apply and Scale. One checklist at a time.",
    },
    {
      id: "monday-matches",
      status: "coming",
      eyebrow: "Monday Matches",
      title: "Your week, sorted.",
      body: "Top picks with deadlines and your next step each week. Save, apply and track each one.",
    },
    {
      id: "clinic",
      status: "coming",
      eyebrow: "Funding Clinic",
      title: "Funding-ready, with help.",
      body: "A live clinic each month and a funding assistant that shows what's missing from your package.",
    },
    {
      id: "circles",
      status: "coming",
      eyebrow: "Ask, give and Circles",
      title: "Small rooms, real accountability.",
      body: "Ask for help, give help, and join pods of 4 to 6 or a 6-month mastermind Circle led by an established founder.",
    },
  ],
  path: {
    eyebrow: "The Fanm Path",
    title: "Idea to funded,",
    titleAccent: "step by step.",
    listLabel: "Stages of the Fanm Path",
    stageOf: (n) => `Stage ${n} of 5`,
    // Link text is unique for each stage so it makes sense alone.
    programsLink: (name) => `Programs for the ${name} stage`,
    // Same stage names as the Scorecard results (scorecard.stages.*.name).
    stages: [
      {
        id: "idea",
        numeral: "I",
        name: "Idea",
        headline: "lay the foundation.",
        body: "Make it official so lenders and funders can see a real business.",
        checklist: [
          "Register your business and get an EIN",
          "Open a business bank account",
          "Write down what you sell and who buys it",
        ],
      },
      {
        id: "launch",
        numeral: "II",
        name: "Launch",
        headline: "build the base.",
        body: "Steady sales and clean records come before any application.",
        checklist: [
          "Run every sale and expense through your business account",
          "Update your books every month",
          "Set a simple monthly sales goal",
        ],
      },
      {
        id: "loan-ready",
        numeral: "III",
        name: "Loan-ready",
        headline: "get your house in order.",
        body: "Lenders fund clean books and clear numbers. This stage gets you there.",
        checklist: [
          "Keep clean books for 6 to 12 months",
          "Know your credit and your cash flow",
          "Build your loan package with an advisor",
        ],
      },
      {
        id: "funded",
        numeral: "IV",
        name: "Ready to apply",
        headline: "apply with a plan.",
        body: "You know your number, what it buys and how it pays back. Now you apply to programs that fit.",
        checklist: [
          "Write down the amount, what it buys and how it pays back",
          "Apply to programs that fit your stage and county",
          "Raise from your village with a rewards crowdfunding plan",
        ],
      },
      {
        id: "scale",
        numeral: "V",
        name: "Scale",
        headline: "grow and give back.",
        body: "You're steady. Now you plan the next move and bring someone with you.",
        checklist: [
          "Plan your next round of funding",
          "Join a Circle for a 6-month mastermind",
          "Become a Giver and pass it on",
        ],
      },
    ],
  },
};

// 5. Pricing (Paper) -------------------------------------------------------------------------------
// Free and Member in view. Circle sits behind "See all plans". No "Most chosen". Paid buttons open the message-only dialog.
export const s05Pricing = {
  eyebrow: "Pricing",
  title: "Start free.",
  titleAccent: "grow into the room.",
  // Honest about what exists today.
  plansNote: "These plans describe the full app. Today, the Scorecard and the programs list are free.",
  switchLabel: "Billing period",
  monthly: "Monthly",
  annual: "Annual",
  trustLine: "Free to start · Cancel anytime · No pitching in our spaces",
  perDay: (cents) => `about ${cents}¢ a day`,
  seeAllPlans: "See all plans",
  founding: {
    title: "Funding-Ready in 90 Days",
    titleAccent: "$149 a year.",
    // Founder decisions: the cap is real, and the 90-day plan comes at no extra cost.
    body: "Full Member access, about 41¢ a day, locked while you stay. If your package isn't complete in 90 days, we'll keep working with you at no extra cost. You just need to finish your checklist steps.",
    cap: "The Founding rate is capped at 100 members.",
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
      "The Scorecard and the Fanm Path checklists",
      "The verified programs list",
      "In the full app: weekly picks with deadlines",
      "In the full app: 3 funding-assistant questions a month",
    ],
    cta: "Get my free score",
  },
  member: {
    name: "Member",
    priceMonthly: "$29",
    unitMonthly: "a month",
    priceAnnual: "$249",
    unitAnnual: "a year",
    annualNote: "Save $99 a year. About 68¢ a day.",
    monthlyNote: "Or $249 a year, about 68¢ a day.",
    why: "Why $29? In the full app, you get local listings checked by people and a live clinic every month. You also get a pod that knows your numbers, and Givers who answer your asks.",
    features: [
      "In the full app: all your Monday picks, early",
      "In the full app: full feed with deadline alerts",
      "In the full app: unlimited funding assistant",
      "In the full app: monthly live clinic",
      "In the full app: accountability pod (4 to 6 members)",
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
};

// 6. FAQ (Paper): native <details>, eleven questions ------------------------------------------------
// The nine from the PRD, in PRD order, plus "check-programs" and "scorecard-answers".
export const s06Faq = {
  id: "faq",
  eyebrow: "Questions",
  title: "Ask us",
  titleAccent: "anything.",
  // "+" icon is decoration. The summary text is the label.
  items: [
    {
      id: "just-ai",
      q: "Is Fanm just AI?",
      a: "No. This version has no AI assistant. AI tools help us research programs, and we check each one against its official site before it goes on the list.",
    },
    {
      id: "no-promise",
      q: "Does Fanm guarantee funding?",
      a: "No. Fanm doesn't guarantee funding. It points you to real programs and helps you get ready. Lenders and funders make every decision.",
    },
    {
      id: "ai-answers",
      q: "Can I rely on the AI's answers?",
      a: "In the full app, an AI assistant can make mistakes. It won't replace a lawyer, an accountant or a financial advisor. Check anything important with a person before you act on it.",
    },
    {
      id: "only-black-women",
      q: "Is Fanm only for Black women?",
      // Founder-approved wording (docs/decisions.md). A legal review comes before a public launch.
      a: "Fanm is built for Black women founders and welcomes every founder who shares our values. No program here is restricted by race.",
    },
    {
      id: "listings",
      q: "How do you keep listings current?",
      a: "Each program shows the date we last checked it. If a check is more than 60 days old, the card says so. Closed programs come off the list. Never pay to apply for a grant. Real grants don't charge application fees.",
      linkLabel: "How to spot a grant scam (FTC)",
      linkHref: "https://consumer.ftc.gov/articles/government-grant-scams",
    },
    {
      id: "check-programs",
      q: "How do you check programs?",
      a: "We find each program on its official site. We list only programs that don't charge a fee to apply. Each card shows the date we checked it and links to the official site. Fanm doesn't run these programs, and a listing isn't a promise of a result.",
      linkLabel: "Browse verified programs",
      linkHref: "/resources",
    },
    {
      id: "scorecard-answers",
      q: "What happens to my Scorecard answers?",
      a: "Your answers are used once to work out your score and a short list of programs. They aren't kept. Fanm may save your score, stage, plan, fixes and county for 12 months, without your name or email. Nothing we save identifies you, and we store nothing else.",
    },
    {
      id: "change-plans",
      q: "Can I change plans?",
      // Founder decision: members can change plans.
      a: "Yes. You can move between Free and Member when you like, and cancel anytime. Circles run as 6-month cohorts, so check the dates before you join one.",
    },
    {
      id: "founding-rate",
      q: "What does the Founding Member rate include?",
      a: "Full Member access for $149 a year, locked for as long as you stay a member. The rate is capped at 100 members. It also includes a 90-day plan, three live clinics and one Giver review of your package. Circles are separate. Founding Members are invited to new Circles first.",
    },
    {
      id: "grant-writing",
      q: "How does grant writing pricing work?",
      a: "Grant writing is a flat-fee add-on at Member rates. A standard application is $750. A complex project is $1,500. We never charge a percentage of your award. You need a readiness score of 50 or higher and a finished document checklist.",
    },
    {
      id: "partner",
      q: "How can my company partner or sponsor?",
      // No link here: /partners is linked from the footer only.
      a: "Banks, companies and economic development groups can sponsor seats, matches and pitch nights. Use the Partner with Fanm link at the bottom of the page.",
    },
  ],
};

// 7. The Letter (Blush) ----------------------------------------------------------------------------
// Founder-approved as it is (docs/decisions.md). The words are unchanged. Paragraph 1 is visible.
// Paragraphs 2 and 3 sit in a disclosure. The drop cap is the first letter of paragraphs[0].
export const s07Letter = {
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
  readMore: "Read the whole letter",
  readLess: "Show less of the letter",
  cta: "Get my free score",
};

// 8. Closing (Forest) ------------------------------------------------------------------------------
// One primary button. No link to /partners here.
export const s08Closing = {
  eyebrow: "Fanm Vanyan · Strong women, together",
  title: "You weren't meant to build",
  titleAccent: "alone.",
  body: "Take the free score. It's two minutes, and you don't need an account.",
  cta: "Get my free score",
  trust: "Free · No account · No credit card",
};

// 9. Footer (Ink) ----------------------------------------------------------------------------------
// Links only: no newsletter field, no email input, no Join. One row leads to /partners.
export const s09Footer = {
  linksLabel: "Footer links",
  links: {
    scorecard: "Scorecard",
    resources: "Resources",
    faq: "FAQ",
    partners: "Partner with Fanm",
  },
  // Same place and same words on every route: see common.help.
  privacyNote: "Fanm may save your score, stage, plan, fixes and county for 12 months. We don't ask for your name or email, and nothing we save identifies you.",
  curationNote: "Fanm curates public resources and is not affiliated with or endorsed by the organizations it lists.",
  copyright: "© 2026 The Fanm Collective · Nobody handed you the map. We're handing it down.",
};

export default {
  statLabels, header, s01Hero, s02HowItWorks, s03VerifiedPrograms, s04WhatYouGet, s05Pricing, s06Faq,
  s07Letter, s08Closing, s09Footer,
};
