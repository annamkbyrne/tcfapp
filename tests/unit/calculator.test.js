import { describe, it, expect } from 'vitest';
import { costOfGoingAlone, costInsideFanm, compare, clamp, LIMITS, money } from '../../src/lib/calculator.js';

const base = { applications: 2, hireWriter: true, mastermindMonths: 6, searchHoursPerWeek: 4, hourlyValue: 25 };

describe('calculator', () => {
  it('on your own, with the PRD defaults', () => {
    expect(costOfGoingAlone(base)).toEqual({ writerCost: 6000, mastermindCost: 1650, searchTimeValue: 5200, total: 7650 });
  });
  it('the writer and mastermind prices are editable assumptions', () => {
    expect(costOfGoingAlone({ ...base, writerCost: 1000, mastermindMonth: 100 })).toMatchObject({ writerCost: 2000, mastermindCost: 600, total: 2600 });
  });
  it('inside Fanm: Circle months when she wants a mastermind, with grant writing at $750', () => {
    expect(costInsideFanm(base)).toEqual({ membership: 894, grantWriting: 1500, total: 2394 });
  });
  it('no mastermind means the $249 Member year', () => {
    expect(costInsideFanm({ ...base, mastermindMonths: 0, hireWriter: false }).total).toBe(249);
  });
  it('Circle runs at least 6 months', () => {
    expect(costInsideFanm({ ...base, mastermindMonths: 2 }).membership).toBe(894);
    expect(costInsideFanm({ ...base, mastermindMonths: 9 }).membership).toBe(1341);
  });
  it('search time is excluded from both totals', () => {
    expect(compare(base).alone.total).toBe(7650);
    expect(compare(base).difference).toBe(7650 - 2394);
  });
  it('clamp holds values inside the range', () => {
    expect(clamp(99, LIMITS.applications)).toBe(10);
    expect(clamp(-3, LIMITS.hourlyValue)).toBe(0);
  });
  it('formats whole dollars', () => {
    expect(money(1234.5)).toBe('$1,235');
  });
});
