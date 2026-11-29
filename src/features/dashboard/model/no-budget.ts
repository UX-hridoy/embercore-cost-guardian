/**
 * The Spend Guardrails zone with no budget set (edge case C1; 01.10 "No
 * budget set" and 01.2). Spend is still shown; there is no pace, forecast
 * or rule, and the card offers to set a budget.
 */
import { todaySpend } from "@/api";
import type { SpendChartProps } from "@/components/guardian/spend-chart/spend-chart";

import { formatMoney, formatMonth } from "../../shared/format";
import type { DashboardData } from "./dashboard-data";
import { axisLabels, recordedDays } from "./spend-figures";

export type NoBudgetView = {
  headline: string;
  description: string;
  project: string;
  spent: string;
  today: string;
  chart: Omit<SpendChartProps, "className">;
  reassurance: string;
  footer: { warn: string; pause: string; hardStop: string };
};

export function noBudgetView(data: DashboardData): NoBudgetView {
  const { budget } = data;
  return {
    headline: "No budget yet",
    description: "Set a monthly limit and Guardian will forecast when you would reach it.",
    project: data.project,
    spent: formatMoney(budget.spentToDate),
    today: formatMoney(todaySpend(budget)?.amount ?? 0),
    chart: {
      days: recordedDays(budget),
      periodDays: budget.periodDays,
      axis: axisLabels(budget),
      label: `Daily spend of ${data.project}, ${formatMonth(budget.periodStart)}`,
      summary: `${formatMoney(budget.spentToDate)} spent so far this month. No budget is set, so there is no pace or forecast.`,
    },
    reassurance: "No forecast without a budget.",
    footer: {
      warn: "Not set",
      pause: "Not set",
      hardStop: budget.hardStopEnabled ? "On" : "Off",
    },
  };
}
