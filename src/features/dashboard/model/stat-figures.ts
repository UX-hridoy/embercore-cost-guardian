/**
 * The four Overview cards (Figma 01.1): wasted now, budget used, saved
 * this month, burn rate. Each meter is a share of its own total: idle ÷
 * all GPUs, spent ÷ limit, working ÷ all GPUs (Figma, Development note).
 * The Saved card has no meter (decision 70); its note compares with the
 * previous month.
 */
import { Flame, Gauge, ShieldCheck, Wallet } from "lucide-react";

import { hasBudgetLimit, percentUsed, type BudgetWithLimit } from "@/api";
import type { StatCardProps } from "@/components/guardian/stat-card/stat-card";

import {
  formatCount,
  formatDayHalf,
  formatMonth,
  formatMoney,
  formatPercent,
  formatRate,
  formatWholeMoney,
} from "../../shared/format";
import type { DashboardData } from "./dashboard-data";
import { idleInstances, openIdleFindings, runningResources } from "./fleet";
import { isLearning } from "./page-state";

export type StatFigure = Pick<
  StatCardProps,
  "tone" | "icon" | "value" | "unit" | "caption" | "note" | "meter"
> & { id: string };

const share = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);

export function statFigures(data: DashboardData): StatFigure[] {
  const { instances, insights, budget, summary } = data;
  const resources = runningResources(instances);
  const totalGpus = resources.reduce((sum, resource) => sum + resource.gpuCount, 0);
  const idle = idleInstances(instances, insights);
  const idleGpus = idle.reduce((sum, instance) => sum + instance.gpuCount, 0);
  const idleRate = idle.reduce((sum, i) => sum + i.gpuCount * i.pricePerGpuHour, 0);
  const wasted = openIdleFindings(insights).reduce((sum, insight) => sum + insight.costSoFar, 0);
  const workingGpus = totalGpus - idleGpus;
  const learning = isLearning(data);

  const wastedCard: StatFigure = {
    id: "wasted",
    // Ember only when money is being wasted (01.4 and 01.2 draw $0.00 in the text color).
    tone: wasted > 0 ? "wasted" : "neutral",
    icon: Flame,
    value: formatMoney(wasted),
    caption: learning
      ? "Wasted right now · not measured yet"
      : `Wasted right now · ${idleGpus} idle ${idleGpus === 1 ? "GPU" : "GPUs"}`,
    note: learning ? "learning" : `+${formatRate(idleRate, "hr")}`,
    meter: {
      value: share(idleGpus, totalGpus),
      label: "Idle GPUs",
      valueText: `${idleGpus} of ${formatCount(totalGpus, "GPU")} idle`,
    },
  };

  const budgetCard: StatFigure = hasBudgetLimit(budget)
    ? {
        id: "budget",
        icon: Wallet,
        value: formatMoney(budget.spentToDate),
        unit: `of ${formatWholeMoney(budget.limit)}`,
        caption: `Budget used · ${formatPercent(percentUsed(budget))}`,
        note: budgetNote(budget),
        meter: {
          value: percentUsed(budget),
          label: "Budget used",
          valueText: `${formatPercent(percentUsed(budget))} of budget used`,
        },
      }
    : {
        id: "budget",
        icon: Wallet,
        value: formatMoney(budget.spentToDate),
        unit: "no budget set",
        caption: "Spent this month",
        note: "no forecast",
        meter: { value: 0, label: "Budget used", valueText: "No budget set" },
      };

  const savedCard: StatFigure = {
    id: "saved",
    icon: ShieldCheck,
    value: formatMoney(budget.savedThisPeriod),
    caption: `Saved this month · ${formatCount(summary.actionsTaken, "action")}`,
    note: savedNote(data, learning),
  };

  const burnCard: StatFigure = {
    id: "burn",
    icon: Gauge,
    value: formatMoney(budget.burnRatePerHour),
    unit: "per hour",
    caption: `Burn rate · ${workingGpus} of ${formatCount(totalGpus, "GPU")} working`,
    note: `${formatCount(totalGpus, "GPU")} · ${formatCount(resources.length, "cluster")}`,
    meter: {
      value: share(workingGpus, totalGpus),
      label: "GPUs working",
      valueText: `${workingGpus} of ${formatCount(totalGpus, "GPU")} working`,
    },
  };

  return [wastedCard, budgetCard, savedCard, burnCard];
}

const DAY = 86_400_000;

/** The budget card's note: when the limit is reached, over budget, or on track. */
function budgetNote(budget: BudgetWithLimit): string {
  if (budget.spentToDate > budget.limit) return "over budget";
  if (budget.forecastLimitReachedAt) {
    return `runs out ${formatDayHalf(budget.forecastLimitReachedAt)}`;
  }
  return "on track";
}

/**
 * The Saved card's note: this month against the whole previous month,
 * "+18% vs October" (decision 70). With no previous month there is
 * nothing to compare: "just started" while Guardian is new, otherwise
 * nothing.
 */
function savedNote(data: DashboardData, learning: boolean): string | undefined {
  const previous = data.summary.savedPreviousPeriod;
  if (previous === null) return learning ? "just started" : undefined;
  if (previous <= 0) return undefined;
  const change = ((data.summary.saved - previous) / previous) * 100;
  const sign = Math.round(change) >= 0 ? "+" : "−";
  const month = formatMonth(Date.parse(data.summary.periodStart) - DAY);
  return `${sign}${formatPercent(Math.abs(change))} vs ${month}`;
}
