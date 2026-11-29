import {
  agreeingSignals,
  amountLeft,
  dailyPace,
  forecastDays,
  paceMultiple,
  percentUsed,
  projectedSpendAtPeriodEnd,
  todaySpend,
} from "./derive";
import type { BudgetWithLimit, Insight } from "./schemas";

const budget: BudgetWithLimit = {
  id: "bud_01",
  scope: "project:llm-research",
  limit: 10_000,
  period: "monthly",
  spentToDate: 8240,
  burnRatePerHour: 31.2,
  forecastLimitReachedAt: null,
  warnAtPercent: 80,
  proposePauseAtPercent: 95,
  hardStopEnabled: false,
  spendByResource: [{ resourceId: "clu_02", amount: 8240 }],
  savedThisPeriod: 1240,
  periodStart: "2025-11-01T00:00:00Z",
  periodDays: 30,
  dailySpend: [
    { date: "2025-11-01", amount: 100, complete: true },
    { date: "2025-11-02", amount: 50, complete: false },
  ],
};

describe("derived budget figures", () => {
  it("works out the pace, the multiple, the share used and what is left", () => {
    expect(dailyPace(budget)).toBeCloseTo(333.333, 3);
    expect(paceMultiple(budget)).toBeCloseTo(2.2464, 4);
    expect(percentUsed(budget)).toBeCloseTo(82.4, 6);
    expect(amountLeft(budget)).toBe(1760);
    expect(amountLeft({ ...budget, spentToDate: 10_012 })).toBe(-12);
  });

  it("gives one forecast day per remaining day, and none when nothing runs", () => {
    const days = forecastDays(budget);
    expect(days).toHaveLength(28);
    expect(days[0]).toEqual({ date: "2025-11-03", amount: 748.8 });
    expect(forecastDays({ ...budget, burnRatePerHour: 0 })).toEqual([]);
  });

  it("projects the end of the period at the current rate", () => {
    const now = Date.UTC(2025, 10, 30, 0, 0);
    expect(projectedSpendAtPeriodEnd(budget, now)).toBeCloseTo(8240 + 31.2 * 24, 6);
    expect(projectedSpendAtPeriodEnd(budget, Date.UTC(2025, 11, 5))).toBe(8240);
  });

  it("finds today only while it is incomplete", () => {
    expect(todaySpend(budget)?.amount).toBe(50);
    expect(
      todaySpend({ ...budget, dailySpend: [{ date: "2025-11-01", amount: 1, complete: true }] }),
    ).toBeUndefined();
  });
});

describe("agreeing signals", () => {
  it("counts the signals that pass, not the unavailable ones", () => {
    const signal = {
      value: 1,
      threshold: 1,
      at: null,
      from: "2025-11-23T08:10:00Z",
      to: "2025-11-24T08:04:00Z",
    };
    const insight = {
      evidence: [
        { ...signal, signal: "gpu-utilization", passes: true },
        { ...signal, signal: "cpu", passes: false },
        { ...signal, signal: "last-activity", passes: null },
      ],
    } as unknown as Insight;
    expect(agreeingSignals(insight)).toBe(1);
  });
});
