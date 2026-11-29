/**
 * What the Spend Guardrails zone shows (Figma 01.1, right card, and the
 * states of 01.10): the forecast, the three budget figures, the Spend
 * Chart, what is driving spend, and the active rules. With no budget set,
 * `no-budget.ts` words the card instead.
 */
import {
  amountLeft,
  dailyPace,
  forecastDays,
  hasBudgetLimit,
  paceMultiple,
  percentUsed,
  projectedSpendAtPeriodEnd,
  todaySpend,
  type Budget,
  type BudgetWithLimit,
} from "@/api";
import type { SpendChartProps } from "@/components/guardian/spend-chart/spend-chart";

import {
  formatAroundMoney,
  formatCountWord,
  formatDate,
  formatDay,
  formatFirstName,
  formatForecastPhrase,
  formatMoney,
  formatMonth,
  formatMonthDay,
  formatMultiplier,
  formatPercent,
  formatRate,
  formatWeekday,
  formatWholeMoney,
} from "../../shared/format";
import { periodEnd } from "./budget-period";
import type { DashboardData } from "./dashboard-data";
import { activityWord, groupResources, idleFindingFor, latestGpuUse } from "./fleet";
import { idleFix, idleFixWords } from "./idle-fix";

const DAY = 86_400_000;

export type SpendHeadlineView = {
  headline: string;
  description: string;
  project: string;
  resets: string;
  /** Who last set the budget, from the activity log, or null when unknown. */
  setBy: { label: string; initial: string } | null;
};

export type SpendMetricsView = {
  spent: string;
  /** "Left of $10,000", or "Over by" in red once spend passes the limit. */
  second: { label: string; value: string; tone: "neutral" | "danger" };
  todayLabel: string;
  today: string;
};

export type SpendRowView = {
  id: string;
  title: string;
  subtitle: string;
  share: string;
  percent: number;
  cost: string;
};

export type SpendFooterView = { warn: string; pause: string; hardStop: string };

/** The budget with its limit, or null with no budget set (01.10, "No budget set"). */
export function budgetWithLimit(data: DashboardData): BudgetWithLimit | null {
  return hasBudgetLimit(data.budget) ? data.budget : null;
}

/** True once spend has passed the limit (edge case C6). */
export const isOverBudget = (budget: BudgetWithLimit) => budget.spentToDate > budget.limit;

export function spendHeadline(data: DashboardData, budget: BudgetWithLimit): SpendHeadlineView {
  const forecast = budget.forecastLimitReachedAt;
  const end = periodEnd(budget);
  const limit = formatWholeMoney(budget.limit);
  const month = formatMonth(budget.periodStart);
  const rate = formatMoney(budget.burnRatePerHour);
  let headline: string;
  let description: string;

  if (isOverBudget(budget)) {
    headline = `Over budget by ${formatMoney(budget.spentToDate - budget.limit)}`;
    description = budget.hardStopEnabled
      ? "Hard stop is on, so jobs are stopped at the limit."
      : "Hard stop is off, so nothing was stopped. Everything is still running.";
  } else if (forecast) {
    const daysEarly = Math.round((end - Date.parse(forecast)) / DAY);
    const fix = idleFix(data, budget);
    headline = `Budget runs out ${formatForecastPhrase(forecast, data.now)}`;
    if (fix) {
      description = `At the current ${rate} an hour. ${idleFixWords(fix, data, budget).sentence}`;
    } else if (daysEarly >= 1) {
      description = `At the current ${rate} an hour, ${month}’s ${limit} is gone ${formatCountWord(daysEarly)} ${daysEarly === 1 ? "day" : "days"} early.`;
    } else {
      description = `At the current ${rate} an hour, ${month}’s ${limit} runs out before the month ends.`;
    }
  } else {
    headline = `On track for ${month}`;
    description =
      budget.burnRatePerHour > 0
        ? `At ${formatMoney(budget.burnRatePerHour * 24)} a day, ${month} ends ${formatAroundMoney(projectedSpendAtPeriodEnd(budget, data.now))} of ${limit}.`
        : `Nothing is running, so spend stays at ${formatMoney(budget.spentToDate)} of ${limit}.`;
  }

  return {
    headline,
    description,
    project: data.project,
    resets: `resets ${formatMonthDay(end)}`,
    setBy: budgetSetter(data, budget),
  };
}

/** Who last set the budget, from the activity log. */
function budgetSetter(data: DashboardData, budget: BudgetWithLimit) {
  const setter = data.settingChanges.find(
    (event) => event.refs.resourceIds.includes(budget.id) && event.actor.includes("@"),
  )?.actor;
  return setter ? { label: `set by ${setter}`, initial: formatFirstName(setter).charAt(0) } : null;
}

export function spendMetrics(budget: BudgetWithLimit): SpendMetricsView {
  const today = todaySpend(budget);
  const left = amountLeft(budget);
  return {
    spent: formatMoney(budget.spentToDate),
    second:
      left < 0
        ? { label: "Over by", value: formatMoney(-left), tone: "danger" }
        : {
            label: `Left of ${formatWholeMoney(budget.limit)}`,
            value: formatMoney(left),
            tone: "neutral",
          },
    todayLabel: `Today · ${formatMultiplier(paceMultiple(budget))} pace`,
    today: formatMoney(today?.amount ?? 0),
  };
}

const pad = (day: number) => String(day).padStart(2, "0");

/** The recorded days of the period: past days, then today. */
export function recordedDays(budget: Budget): SpendChartProps["days"] {
  const multiple = hasBudgetLimit(budget) ? formatMultiplier(paceMultiple(budget)) : null;
  return budget.dailySpend.map((day) => ({
    kind: day.complete ? ("past" as const) : ("today" as const),
    amount: day.amount,
    when: formatDay(`${day.date}T00:00:00Z`),
    valueText: formatMoney(day.amount),
    detail: day.complete || !multiple ? undefined : `${multiple} the daily pace`,
  }));
}

/** Weekly labels under the chart, left out where they would crowd today's or the last day's. */
export function axisLabels(budget: Budget): SpendChartProps["axis"] {
  const todayIndex = budget.dailySpend.length; // counted from 1
  const weekly = [1, 8, 15, 22, 29].filter(
    (day) => day < budget.periodDays - 1 && Math.abs(day - todayIndex) > 1,
  );
  const days = [...new Set([...weekly, todayIndex, budget.periodDays])].sort((a, b) => a - b);
  return days.map((day) => ({ day, label: pad(day) }));
}

/** The Spend Chart's days, pace line, axis and words. */
export function spendChartView(
  data: DashboardData,
  budget: BudgetWithLimit,
): Omit<SpendChartProps, "className"> {
  const multiple = formatMultiplier(paceMultiple(budget));
  const forecast = forecastDays(budget).map((day) => ({
    kind: "forecast" as const,
    amount: day.amount,
    when: formatDay(`${day.date}T00:00:00Z`),
    valueText: formatAroundMoney(day.amount, { capitalize: true }),
    detail: "Forecast at the current rate",
  }));
  const pace = dailyPace(budget);
  const runsOut = budget.forecastLimitReachedAt
    ? ` At this rate the budget runs out around ${formatForecastPhrase(budget.forecastLimitReachedAt, data.now)}.`
    : " At this rate spend stays under the budget this month.";
  return {
    days: [...recordedDays(budget), ...forecast],
    periodDays: budget.periodDays,
    pace: { amount: pace, label: `Budget pace · ${formatRate(pace, "day", { spaced: true })}` },
    forecastLabel: forecast.length ? "Forecast" : undefined,
    axis: axisLabels(budget),
    label: `Daily spend of ${data.project}, ${formatMonth(budget.periodStart)}`,
    summary: `${formatMoney(budget.spentToDate)} of ${formatWholeMoney(budget.limit)} spent so far. Today’s rate is ${multiple} the daily pace of ${formatMoney(pace)}.${runsOut}`,
  };
}

/** One row per resource in this period's spend, largest first. */
export function spendRows(data: DashboardData): SpendRowView[] {
  const { budget } = data;
  const resources = groupResources(data.instances);
  const pauseTarget = data.budgetAction?.targetResourceId ?? null;
  return budget.spendByResource.map((entry) => {
    const resource = resources.find((r) => r.id === entry.resourceId);
    const percent = budget.spentToDate > 0 ? (entry.amount / budget.spentToDate) * 100 : 0;
    const subtitle = resource ? spendSubtitle(data, resource) : "";
    return {
      id: entry.resourceId,
      title: resource?.name ?? entry.resourceId,
      subtitle: entry.resourceId === pauseTarget ? `${subtitle} · pause target` : subtitle,
      share: formatPercent(percent),
      percent,
      cost: formatMoney(entry.amount),
    };
  });
}

const WEEK = 7 * DAY;

/** Why a resource costs what it does: idle, protected, stopped, new, or how busy it is. */
function spendSubtitle(data: DashboardData, resource: ReturnType<typeof groupResources>[number]) {
  const idle = idleFindingFor(resource, data.insights);
  if (idle?.idleSince) return `Idle since ${formatWeekday(idle.idleSince)}`;
  if (resource.protected) return "Protected";
  if (resource.instances.every((instance) => instance.status !== "running")) return "Stopped";
  const started = Date.parse(resource.startedAt);
  // A job started in the last week says when (01.1: "Started Thursday"). The pause
  // target always does, because how long it has run matters when pausing it (01.10:
  // "Started 15 Nov · pause target").
  if (data.now - started < WEEK) return `Started ${formatWeekday(started)}`;
  if (
    resource.id === data.budgetAction?.targetResourceId &&
    started > Date.parse(data.budget.periodStart)
  ) {
    return `Started ${formatDate(started)}`;
  }
  const word = activityWord(latestGpuUse(data.readings.get(resource.id)));
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export function spendFooter(budget: BudgetWithLimit): SpendFooterView {
  const used = percentUsed(budget);
  const at = (percent: number) =>
    used >= percent ? `At ${formatPercent(percent)} · passed` : `At ${formatPercent(percent)}`;
  return {
    warn:
      used >= budget.warnAtPercent
        ? at(budget.warnAtPercent)
        : `At ${formatPercent(budget.warnAtPercent)} · not reached`,
    pause: at(budget.proposePauseAtPercent),
    hardStop: budget.hardStopEnabled ? "On" : "Off",
  };
}

/** How much Guardian may do on its own about a budget: the autonomy row for a graceful stop. */
export function autonomyLine(data: DashboardData): string | null {
  const level = data.settings.autonomy.find((s) => s.actionType === "graceful-stop-job")?.level;
  if (level === "ask-first") return "Guardian asks before pausing.";
  if (level === "suggest-only") return "Guardian only suggests a pause.";
  if (level === "automatic") return "Guardian pauses automatically.";
  return null;
}

/** The buttons under the chart and the calm line beside them. */
export type SpendActionsView = {
  /** The open budget finding to review, with the button's look, or null. */
  review: { insightId: string; label: string; variant: "default" | "outline" } | null;
  /** "Raise budget" (the budget panel, card 5d), shown with a forecast or an overrun. */
  raiseBudget: boolean;
  /** "Edit guardrails", shown when the budget is on track. */
  editGuardrails: boolean;
  reassurance: string | null;
};

export function spendActions(data: DashboardData, budget: BudgetWithLimit): SpendActionsView {
  const over = isOverBudget(budget);
  const proposal = data.insights.find(
    (insight) =>
      insight.type === "budget-forecast" && insight.status === "open" && insight.proposedActionId,
  );
  const onTrack = !over && !budget.forecastLimitReachedAt;
  const fix = !over && budget.forecastLimitReachedAt ? idleFix(data, budget) : null;

  // An approved rule waits for its trigger (03.3): the card says it is on.
  const ruleOn = data.budgetAction?.status === "approved" ? data.budgetAction.trigger : null;

  let reassurance = autonomyLine(data);
  if (ruleOn) reassurance = `Pause rule on at ${formatWholeMoney(ruleOn.atSpend)}.`;
  else if (over && !budget.hardStopEnabled) reassurance = "Nothing was stopped.";
  else if (fix) reassurance = idleFixWords(fix, data, budget).short;
  else if (onTrack && percentUsed(budget) < budget.warnAtPercent) {
    reassurance = "No rule has triggered.";
  }

  return {
    review: proposal
      ? ruleOn
        ? { insightId: proposal.id, label: "View pause rule", variant: "outline" }
        : over
          ? { insightId: proposal.id, label: "Review & pause", variant: "default" }
          : { insightId: proposal.id, label: "Review pause rule", variant: "outline" }
      : null,
    raiseBudget: !onTrack,
    editGuardrails: onTrack,
    reassurance,
  };
}
