// src/lib/copy/scorecard.js: the Funding-Ready Scorecard at /scorecard.
// Questions, answers and fix lines follow PRD Part V, Decision #13.
// Points are NOT stored here. They live in src/lib/scorecard/index.js (one source of truth).
// Questions are keyed by number (1-8). Answers are keyed by the same option ids as QUESTIONS in that module.
// Stage and plan keys match STAGES[].id and STAGES[].plan in that module.

export const intro = {
  meta: "Free · 8 questions · 2 minutes",
  title: "Are you funding-ready?",
  titleAccent: "Let's find out.",
  body: "Answer 8 short questions. See your score, your stage on the Fanm Path and the three things to fix first.",
  cta: "Start my scorecard",
  note: "No credit card. No account. Every question has an honest answer, even if the answer is \"not yet\".",
};

export const progress = {
  label: "Scorecard progress",
  questionOf: (n, total) => `Question ${n} of ${total}`,
  // Spoken when a new question appears (live region).
  announce: (n, total, text) => `Question ${n} of ${total}. ${text}`,
};

export const controls = {
  back: "Back",
  backToQuestion: (n) => `Back to question ${n}`,
  hint: "Choose an answer to move on.",
  hintKeyboard: "Use the arrow keys to pick an answer. Press Enter to choose it.",
};

// Shown when she tries to leave mid-scorecard. v1 keeps nothing in storage, so leaving loses her answers.
export const leaveConfirm = {
  title: "Leave the scorecard?",
  body: "Your answers aren't saved. If you leave now, you'll start again next time.",
  leave: "Leave",
  stay: "Stay and keep going",
};

// Retake while a save is still pending.
export const retakeConfirm = {
  title: "Retake the scorecard?",
  body: "Your score is still saving. If you retake now, this result may not save.",
  retake: "Retake anyway",
  stay: "Wait for the save",
};

// Status text for live regions (role="status", polite).
export const status = {
  saving: "Saving…",
  savingSpoken: "Saving your results",
  resultsReady: "Your results are ready.",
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
    // PRD: "It's the first thing lenders check." Reworded to avoid a first/only phrase. Flagged for product-lead.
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
    fix: "Focus on steady monthly sales first. Some programs fund pre-revenue businesses, and your matches will show them.",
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
    // PRD adds "The Library has a template." The Library is not in v1, so that line is left out. Flagged for product-lead.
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

export const emailStep = {
  title: "Where should we send",
  titleAccent: "your results?",
  nameLabel: "First name",
  emailLabel: "Email",
  emailHint: "Use an email you check. Example: name@example.com",
  countyLabel: "County",
  countyPlaceholder: "Choose a county",
  counties: {
    "miami-dade": "Miami-Dade",
    broward: "Broward",
    "palm-beach": "Palm Beach",
    other: "Somewhere else",
  },
  submit: "Show my results",
  submitting: "Saving your results",
  // Shown next to the disabled button so a screen reader knows why it is off.
  disabledHint: "Add your first name and a valid email to see your results.",
  // Matches SPEC.md: name and email stay in the browser; only the score result and county are saved.
  why: "Your name and email stay on this device. Fanm doesn't receive them. We save only your score, your stage and your county.",
  noEmailSent: "Demo: no email is actually sent. You'll see your results on the next screen.",
};

// Field and form errors. Plain, kind, next to the problem. No "we", no "oops".
export const errors = {
  noAnswer: "Choose an answer to continue.",
  noAnswerPreferNot: "Choose an answer to continue. \"Prefer not to say\" is fine.",
  nameMissing: "Enter your first name to continue.",
  emailMissing: "Enter your email to see your results.",
  emailMissingAt: "That email is missing an @. Check it and try again.",
  emailInvalid: "That email doesn't look right. Enter one like name@example.com.",
  // Save failed but her result is still on screen.
  saveFailed: "Your score didn't save this time. Check your connection and tap Try again. Your results are still here.",
  offline: "You're offline. Your results are on this screen. Reconnect and tap Try again to save them.",
  rateLimited: "That's a lot of tries in a row. Wait a minute, then try again.",
  rejected: "Something in your answers didn't go through. Go back, check your answers and try again.",
  generic: "Something went wrong. Wait a moment and try again.",
  summary: (n) => `Check the ${n} problem${n === 1 ? "" : "s"} below to continue.`,
};

export const results = {
  greeting: (name) => `Here are your results, ${name}.`,
  greetingCounty: (name, county) => `Here are your results, ${name}. We'll point you to programs in ${county}.`,
  greetingNoName: "Here are your results.",
  scoreLabel: "Your score",
  scoreOf: (n) => `${n} out of 100`,
  barLabel: "Your score out of 100",
  stageLabel: "Your stage on the Fanm Path",
  stageOf: (label) => `Stage ${label}`,
  fixesTitle: "3 things to fix first",
  fixesIntro: "These match your three lowest answers.",
  fixesNoneLeft: "You scored full points on every question. Take the next step below.",
  planTitle: "The plan that fits you",
  nextStep: "Get my free matches",
  retake: "Retake the scorecard",
  noEmailSent: "Demo: no email is actually sent.",
  noPromise: "This score is a guide, not a decision. Lenders and funders decide who gets money.",
  saved: "Your score and county are saved. Your name and email stay on this device.",
  retry: "Try again",
  printOrSave: "Take a screenshot to keep your results.",
};

// Stage text, keyed by STAGES[].id. Headlines and plans are from PRD Part V, Decision #13.
export const stages = {
  idea: {
    label: "I. Idea",
    headline: "You're laying the foundation.",
    plan: "Free: start the Idea checklist",
    planNote: "Start with the free checklist. It walks you through registering, banking and tracking your money.",
  },
  launch: {
    label: "II. Launch",
    headline: "You're building the base.",
    plan: "Member (Founding rate)",
    planNote: "Member gives you weekly matches, the Fanm Path checklists and a monthly live clinic.",
  },
  "loan-ready": {
    label: "III. Loan-ready",
    headline: "You're closer than you think.",
    plan: "Member (Founding rate), with the Funding-Ready in 90 Days plan",
    planNote: "The 90-day plan helps you finish your funding package, one checklist step at a time.",
  },
  funded: {
    label: "IV. Funded",
    headline: "You're ready to apply.",
    plan: "Member, plus a grant-writing add-on",
    planNote: "Grant writing is a flat-fee add-on at Member rates. Funders still make every decision.",
  },
  scale: {
    label: "V. Scale",
    headline: "You're ready for the room.",
    plan: "Circle, and an invitation to become a Giver",
    planNote: "A Circle puts you in a 6-month mastermind. As you grow, you can give back as a Giver.",
  },
};

export default { intro, progress, controls, leaveConfirm, retakeConfirm, status, questions, emailStep, errors, results, stages };
