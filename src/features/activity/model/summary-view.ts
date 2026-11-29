/**
 * The "This month" card of the Activity page (Figma 05.1), from
 * `getActivitySummary()`: money saved with its weekly bars, actions taken,
 * undone, and what Guardian stopped, paused and muted.
 */
import type { ActivitySummary } from "@/api";
import type { KeyValueIcon } from "@/components/guardian/key-value-row/key-value-row";

import { formatMoney, formatMonth, formatNumber, formatRoundedMoney } from "../../shared/format";

export type WeekBar = {
  /** "W1": shown under the bar. */
  short: string;
  /** "Week 1": read by screen readers. */
  long: string;
  amount: string;
  /** The bar's height as a share of the tallest week, 0 to 100. */
  percent: number;
  /** The current week, drawn in the brighter color. */
  current: boolean;
};

export type SummaryView = {
  month: string;
  saved: string;
  weeks: WeekBar[];
  actions: { value: string; suffix: string };
  undone: string;
  breakdown: { icon: KeyValueIcon; label: string; value: string; amount: string }[];
};

export function summaryView(summary: ActivitySummary): SummaryView {
  const largest = Math.max(0, ...summary.savedByWeek.map((week) => week.amount));
  const last = summary.savedByWeek.length - 1;
  return {
    month: formatMonth(summary.periodStart),
    saved: formatMoney(summary.saved),
    weeks: summary.savedByWeek.map((week, index) => ({
      short: `W${index + 1}`,
      long: `Week ${index + 1}`,
      amount: formatRoundedMoney(week.amount),
      percent: largest > 0 ? (week.amount / largest) * 100 : 0,
      current: index === last,
    })),
    actions: {
      value: formatNumber(summary.actionsTaken),
      suffix: `· ${formatNumber(summary.approved)} approved, ${formatNumber(summary.automatic)} automatic`,
    },
    undone: formatNumber(summary.undone),
    breakdown: [
      {
        icon: "stop",
        label: "Stopped",
        value: "Idle clusters",
        amount: formatNumber(summary.stoppedIdleClusters),
      },
      {
        icon: "time",
        label: "Paused",
        value: "Jobs at the budget",
        amount: formatNumber(summary.pausedJobsAtBudget),
      },
      {
        icon: "lock",
        label: "Muted",
        value: "Dismissed as busy",
        amount: formatNumber(summary.mutedAsBusy),
      },
    ],
  };
}
