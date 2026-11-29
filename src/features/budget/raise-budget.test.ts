import { hasBudgetLimit, type BudgetWithLimit } from "@/api";
import { createTestApi } from "@/api/mock/testing";

import { parseLimit, raiseRows, suggestedLimit } from "./raise-budget";

async function mondayBudget(scenario = "monday-morning") {
  const { api, clock } = createTestApi(scenario);
  const budget = await api.getBudget("project:llm-research");
  if (!hasBudgetLimit(budget)) throw new Error("Expected a budget");
  return { budget: budget as BudgetWithLimit, now: clock.now() };
}

describe("parseLimit (board 06.1, Raise the budget)", () => {
  it.each([
    ["$14,000", 14_000],
    ["14000", 14_000],
    [" 12,500.50 ", 12_500.5],
  ])("reads %j as %d", (text, limit) => {
    expect(parseLimit(text, 10_000)).toEqual({ ok: true, limit });
  });

  it.each([
    ["", "Enter a monthly limit."],
    ["fourteen", "Enter an amount in dollars, like $14,000."],
    ["-500", "Enter an amount in dollars, like $14,000."],
    ["9000", "Enter more than the current $10,000."],
    ["10000", "Enter more than the current $10,000."],
    ["200000000", "Enter $100,000,000 or less."],
  ])("refuses %j: %s", (text, error) => {
    expect(parseLimit(text, 10_000)).toEqual({ ok: false, error });
  });
});

describe("suggestedLimit", () => {
  it("is $14,000 on Monday: its 95% pause point stays above where the month ends", async () => {
    const { budget, now } = await mondayBudget();
    expect(suggestedLimit(budget, now)).toBe(14_000);
  });
});

describe("raiseRows", () => {
  it("says the money lasts the month and where the warn and pause points move", async () => {
    const { budget, now } = await mondayBudget();
    expect(raiseRows(budget, 14_000, now)).toEqual([
      { icon: "save", label: "Runs out", value: "Not this month. November ends around $13,230" },
      { icon: "time", label: "Warn", value: "Moves from $8,000 to $11,200" },
      { icon: "time", label: "Pause", value: "Moves from $9,500 to $13,300" },
    ]);
  });

  it("gives a rough run-out moment when the new limit is still reached", async () => {
    const { budget, now } = await mondayBudget();
    expect(raiseRows(budget, 11_000, now)[0]?.value).toBe("Around Friday night");
  });
});
