// "Real cost of going it alone" calculator, PRD Part IV section 6. Pure functions, no React.
// The market rates below are the PRD's assumptions. They have no citable source yet (content/stats.json
// marks grant-size-range as "drop"), so the UI shows the "On your own" column only when that stat is live.
export const GRANT_WRITER_PER_PROPOSAL = 3000;
export const MASTERMIND_PER_MONTH = 275;
export const MEMBER_ANNUAL = 249;
export const CIRCLE_MONTHLY = 149;
export const GRANT_ADDON_FEE = 750;

export const LIMITS = {
  applications: { min: 0, max: 10, step: 1, def: 2 },
  mastermindMonths: { min: 0, max: 12, step: 1, def: 6 },
  searchHoursPerWeek: { min: 0, max: 15, step: 1, def: 4 },
  hourlyValue: { min: 0, max: 500, step: 5, def: 25 },
};

export const clamp = (n, { min, max }) => Math.min(max, Math.max(min, n));

export function costOfGoingAlone({ applications, hireWriter, mastermindMonths, searchHoursPerWeek, hourlyValue }) {
  const writerCost = hireWriter ? applications * GRANT_WRITER_PER_PROPOSAL : 0;
  const mastermindCost = mastermindMonths * MASTERMIND_PER_MONTH;
  const searchTimeValue = searchHoursPerWeek * 52 * hourlyValue;
  return { writerCost, mastermindCost, searchTimeValue, total: writerCost + mastermindCost };
}

export function costInsideFanm({ applications, hireWriter, mastermindMonths }) {
  const circleMonths = mastermindMonths > 0 ? Math.max(6, mastermindMonths) : 0; // Circles run in 6-month cohorts
  const membership = circleMonths > 0 ? circleMonths * CIRCLE_MONTHLY : MEMBER_ANNUAL;
  const grantWriting = hireWriter ? applications * GRANT_ADDON_FEE : 0;
  return { membership, grantWriting, total: membership + grantWriting };
}

export function compare(inputs) {
  const alone = costOfGoingAlone(inputs);
  const inside = costInsideFanm(inputs);
  return { alone, inside, difference: alone.total - inside.total };
}

export const money = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
