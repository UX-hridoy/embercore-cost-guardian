import type { Budget } from "@/api";

const DAY = 86_400_000;

/** The moment the budget period ends (and the budget resets): Dec 1 for November. */
export const periodEnd = (budget: Pick<Budget, "periodStart" | "periodDays">) =>
  Date.parse(budget.periodStart) + budget.periodDays * DAY;
