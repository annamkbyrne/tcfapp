// src/lib/copy/scorecard.js: the Funding-Ready Scorecard at /scorecard (v1.1).
// No intro screen, no name or email step, no save messages. The save is silent.
// Questions 1-8 are scored (PRD Part V, Decision #13). Question 9 is the county and is not scored.
// Points are NOT stored here. They live in src/lib/scorecard/index.js (one source of truth).
// Questions are keyed by number (1-8). Answers use the same option ids as QUESTIONS in that module.
// Stage and plan keys match STAGES[].id and STAGES[].plan in that module.

// Three notice lines above Question 1, shown before any tap (WCAG 3.2.2).
export const notices = {
  title: "Before you start",
  tapToMove: "Tap an answer and you move on. You can go back any time.",
  // Matches common.privacy.line. Kept here so the screen has one place to read.
  privacy: "Fanm may save your score, stage, plan, fixes and county for 12 months. We don't ask for your name or email, and nothing we save identifies you.",
  guide: "This score is a guide, not a decision about funding.",
};

export const progress = {
  label: "Scorecard progress",
  total: 9,
  questionOf: (n, total) => `Question ${n} of ${total}`,
  // Spoken when a new question appears (live region).
  announce: (n, total, text) => `Question ${n} of ${total}. ${text}`,
};

export const controls = {
  back: "Back",
  next: "Next",
  close: "Close",
  closeLabel: "Close the scorecard",
  hint: "Choose an answer to move on.",
  hintKeyboard: "Use the arrow keys to pick an answer. Press Enter to choose it.",
};

// Shown when she closes the scorecard partway. v1.1 keeps nothing in storage, so leaving loses her answers.
// Kept because the acceptance criteria keep the Leave dialog (AC-SC11-5). The retake confirm is gone.
export const leaveConfirm = {
  title: "Leave the scorecard?",
  body: "Your answers aren't saved. If you leave now, you'll start again next time.",
  leave: "Leave",
  stay: "Stay and keep going",
};

export const questions = {
  1: {
    text: "Is your business registered?",
    answers: {
      "not-yet": "Not yet",
      "sole-no-ein": "Sole proprietor, no EIN",
      "sole-ein": "Sole proprietor with EIN",
      "llc-ein": "LLC or corporation with EIN",
    },
    fix: "Register your business and get a free EIN from the IRS. Most grants and loans ask for both.",
  },
  2: {
    text: "Do you have a business bank account?",
    answers: {
      mixed: "No, it's mixed with personal",
      "yes-but-mix": "Yes, but I still mix them",
      "business-only": "Yes, used only for business",
    },
    fix: "Open a business account and run every sale and expense through it. Lenders look at it early.",
  },
  3: {
    text: "How do you track your money?",
    answers: {
      "not-yet": "I don't yet",
      sometimes: "Receipts or a spreadsheet, sometimes",
      monthly: "Updated every month",
      "software-pl": "Software or a bookkeeper, with a profit and loss statement",
    },
    fix: "Get your books current and produce a simple profit and loss statement.",
  },
  4: {
    text: "How many years of business tax returns have you filed?",
    answers: {
      none: "None yet",
      one: "One year",
      "two-plus": "Two or more",
    },
    fix: "File this year's business return on time. Many loans ask for two years.",
  },
  5: {
    text: "What's your average monthly revenue over the last 6 months?",
    answers: {
      none: "No revenue yet",
      "under-2k": "Under $2K",
      "2k-10k": "$2K to $10K",
      "over-10k": "Over $10K",
    },
    fix: "Focus on steady monthly sales first. Some programs fund pre-revenue businesses, and the programs list shows them.",
  },
  6: {
    text: "Do you know how much funding you need, and for what?",
    answers: {
      "not-yet": "Not yet",
      rough: "A rough number",
      "number-and-use": "A number and what it buys",
      "written-budget": "A written budget showing how it pays back",
    },
    fix: "Write down the amount, what it buys and how it helps you earn more.",
  },
  7: {
    text: "Do you have a business plan or pitch?",
    answers: {
      no: "No",
      "in-head": "It's in my head",
      "one-page": "A one-page plan or a deck",
      "plan-and-deck": "A plan and deck updated in the last 6 months",
    },
    fix: "Write a one-page plan. Cover what you sell, who buys it and what you need.",
  },
  8: {
    text: "Do you know your personal credit score?",
    answers: {
      "dont-know": "I don't know",
      "under-600": "Under 600",
      "600-679": "600 to 679",
      "680-plus": "680 or higher",
      "prefer-not": "Prefer not to say",
    },
    fix: "Check your score for free and know where you stand before you apply for a loan.",
  },
};

// Question 9: unscored. Answer ids map to the county sent to the server:
// "miami-dade", "broward" and "palm-beach" are sent as is. The answer id "other" sends the Function value "elsewhere".
// "rather-not" sends no county.
export const county = {
  title: "Last one. Where is your business?",
  why: "This doesn't change your score. It helps show programs near you.",
  legend: "Where is your business?",
  answers: {
    "miami-dade": "Miami-Dade",
    broward: "Broward",
    "palm-beach": "Palm Beach",
    other: "Somewhere else in Florida",
    "rather-not": "I'd rather not say",
  },
  next: "Show my results",
  // Inline reason at the point of collection (AC-PRIV-1.2).
  privacy: "Fanm may save your score, stage, plan, fixes and county for 12 months. We don't ask for your name or email, and nothing we save identifies you.",
};

// Field errors. Plain, kind, next to the problem. No "we", no "oops".
export const errors = {
  noAnswer: "Choose an answer to continue.",
  noAnswerPreferNot: "Choose an answer to continue. \"Prefer not to say\" is fine.",
  noCounty: "Choose an answer to continue. \"I'd rather not say\" is fine.",
};

export const results = {
  // Spoken in a polite live region when the results appear.
  ready: "Your results are ready.",
  heading: (n) => `You're at ${n} out of 100.`,
  scoreOf: (n) => `${n} out of 100`,
  barLabel: "Your score out of 100",
  stageLine: (stage, county) => `${stage} · ${county}`,
  stageLineNoCounty: (stage) => stage,
  // Sits directly under the score.
  guide: "This score is a guide, not a decision about funding. Lenders and funders decide who gets money.",
  // The one primary button. It never says or implies she qualifies, is matched or will be funded.
  ctaCounty: (county) => `See programs in ${county}`,
  ctaAll: "See all programs",
  fixesTitle: "3 things to fix first",
  fixesIntro: "These match your three lowest answers.",
  fixesNoneLeft: "You scored full points on every question. Nothing to fix right now.",
  programs: {
    title: "Programs to look at next",
    intro: "These are places to look. Whether they say yes is up to them.",
    // Chips describe tags on the program, not her eligibility.
    fits: (stage, county) => `Fits ${stage} · ${county}`,
    fitsStage: (stage) => `Fits ${stage}`,
    fitsCoverage: (coverage) => coverage,
    checked: (date) => `Checked ${date}`,
    visit: (provider) => `Go to ${provider}'s official site`,
    opensNewTab: "(opens in a new tab)",
    // When the matcher returns nothing (AC-MATCH-4).
    emptyLine: "Free advising is a good place to start. It's open to most founders.",
    emptyLink: "See all programs",
  },
  planTitle: "The plan that fits you",
  retake: "Retake the scorecard",
};

// Stage text, keyed by STAGES[].id. Headlines and plans are from PRD Part V, Decision #13.
// `label` is the display label on results and on the Path. Stage IV does not say "Funded":
// a founder who scored 80 has said she is ready to apply, not that she has funding.
// `short` is for chips: "Fits Stage II · Broward". `name` is the plain stage name.
export const stages = {
  idea: {
    label: "I. Idea",
    short: "Stage I",
    name: "Idea",
    headline: "You're laying the foundation.",
    plan: "Free: start the Idea checklist",
    planNote: "Start with the free checklist. It walks you through registering, banking and tracking your money.",
  },
  launch: {
    label: "II. Launch",
    short: "Stage II",
    name: "Launch",
    headline: "You're building the base.",
    plan: "Member (Founding rate)",
    planNote: "Member gives you weekly matches, the Fanm Path checklists and a monthly live clinic in the full app.",
  },
  "loan-ready": {
    label: "III. Loan-ready",
    short: "Stage III",
    name: "Loan-ready",
    headline: "You're closer than you think.",
    plan: "Member (Founding rate), with the Funding-Ready in 90 Days plan",
    planNote: "The 90-day plan helps you finish your funding package, one checklist step at a time.",
  },
  funded: {
    label: "IV. Ready to apply",
    short: "Stage IV",
    name: "Ready to apply",
    headline: "You're ready to apply.",
    plan: "Member, plus a grant-writing add-on",
    planNote: "Grant writing is a flat-fee add-on at Member rates. Funders still make every decision.",
  },
  scale: {
    label: "V. Scale",
    short: "Stage V",
    name: "Scale",
    headline: "You're ready for the room.",
    plan: "Circle, and an invitation to become a Giver",
    planNote: "A Circle puts you in a 6-month mastermind. As you grow, you can give back as a Giver.",
  },
};

export default { notices, progress, controls, leaveConfirm, questions, county, errors, results, stages };
