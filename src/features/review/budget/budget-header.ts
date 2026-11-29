/**
 * The top of the budget review panel (Figma 03.1 to 03.4): the status
 * mark, eyebrow, headline, the line under it, the chips, and the three
 * figures of the strip.
 */
import { projectedSpendAtPeriodEnd } from "@/api";
import type { MetricStripItem } from "@/components/guardian/metric-strip/metric-strip";

import { periodEnd } from "../../dashboard/model/budget-period";
import {
  formatClock,
  formatCountWord,
  formatDayHalf,
  formatDayTime,
  formatFirstName,
  formatForecastPhrase,
  formatMoney,
  formatMonth,
  formatMonthDay,
  formatWeekday,
  formatWholeMoney,
} from "../../shared/format";
import type { ChipView, ReviewHeader } from "../model/review-header";
import {
  checkpointKnown,
  overBudget,
  pauseTarget,
  triggerMoment,
  type BudgetPhase,
  type BudgetReviewInput,
} from "./budget-input";

const DAY = 86_400_000;

/** The chips of the Spend Guardrails card: project, reset day, who set the budget. */
function budgetChips(input: BudgetReviewInput): ChipView[] {
  const { data, budget } = input;
  const setter = data.settingChanges.find(
    (event) => event.refs.resourceIds.includes(budget.id) && event.actor.includes("@"),
  )?.actor;
  return [
    { kind: "project", label: data.project },
    { kind: "date", label: `resets ${formatMonthDay(periodEnd(budget))}` },
    ...(setter
      ? [
          {
            kind: "owner" as const,
            label: `set by ${setter}`,
            initial: formatFirstName(setter).charAt(0),
          },
        ]
      : []),
  ];
}

/** The forecast in one line, as the open finding's description says it (03.1). */
function forecastLine(input: BudgetReviewInput): string {
  const { budget } = input;
  const rate = formatMoney(budget.burnRatePerHour);
  const month = formatMonth(budget.periodStart);
  const limit = formatWholeMoney(budget.limit);
  if (overBudget(budget)) {
    return budget.hardStopEnabled
      ? "Hard stop is on, so jobs are stopped at the limit."
      : "Hard stop is off, so nothing was stopped. Everything is still running.";
  }
  const forecast = budget.forecastLimitReachedAt;
  if (!forecast) return `At ${rate} an hour, ${month} stays under ${limit}.`;
  const daysEarly = Math.round((periodEnd(budget) - Date.parse(forecast)) / DAY);
  return daysEarly >= 1
    ? `At ${rate} an hour, ${month}’s ${limit} is gone ${formatCountWord(daysEarly)} ${daysEarly === 1 ? "day" : "days"} early.`
    : `At ${rate} an hour, ${month}’s ${limit} runs out before the month ends.`;
}

/** The finding's headline: when the money runs out, or by how much it is over. */
function findingTitle(input: BudgetReviewInput): string {
  const { budget, now } = input;
  if (overBudget(budget)) return `Over budget by ${formatMoney(budget.spentToDate - budget.limit)}`;
  const forecast = budget.forecastLimitReachedAt;
  return forecast
    ? `Budget runs out ${formatForecastPhrase(forecast, now)}`
    : input.insight.headline;
}

/** The trigger in dollars: "$9,500". */
export const triggerText = (input: BudgetReviewInput) =>
  formatWholeMoney(input.action?.trigger?.atSpend ?? 0);

/** When spend reached the trigger and the stop began: the end of step 1. */
export const triggeredAt = (input: BudgetReviewInput) => input.action?.steps[0]?.finishedAt ?? null;

/** True when spend was already past the trigger when the rule was approved (no wait at all). */
export function triggeredOnApproval(input: BudgetReviewInput): boolean {
  const step = input.action?.steps[0];
  return step?.startedAt != null && step.startedAt === step.finishedAt;
}

export function budgetHeader(input: BudgetReviewInput, phase: BudgetPhase): ReviewHeader {
  const { insight, action } = input;
  const chips = budgetChips(input);
  const target = pauseTarget(input)?.name ?? "the job";
  const trigger = triggerText(input);
  const header = (
    tone: ReviewHeader["tone"],
    eyebrow: string,
    title: string,
    description: string,
  ): ReviewHeader => ({ tone, eyebrow, title, description, chips });

  switch (phase) {
    case "proposal":
      return header(
        "budget",
        "Spend Guardrails · Finding",
        findingTitle(input),
        forecastLine(input),
      );
    case "rule-on":
      return header(
        "done",
        "Spend Guardrails · Rule active",
        "The pause rule is on",
        `Guardian will tell you when spend reaches ${trigger}, then stop ${target} gracefully.`,
      );
    case "running":
      return header(
        "progress",
        "Spend Guardrails · Rule triggered",
        `Pausing ${target}`,
        `Spend reached ${trigger}. Guardian asked the job to save its work and stops it once it has. You can close this panel.`,
      );
    case "paused": {
      const at = triggeredAt(input);
      const saved = checkpointKnown(pauseTarget(input))
        ? "The job saved a checkpoint, then stopped."
        : "The job was asked to save, then stopped.";
      const when = triggeredOnApproval(input)
        ? `Spend was past ${trigger} when the rule was approved${at ? ` at ${formatClock(at)}` : ""}.`
        : at
          ? `Spend reached ${trigger} at ${formatClock(at)} on ${formatWeekday(at)}.`
          : `Spend reached ${trigger}.`;
      return header(
        "budget",
        "Spend Guardrails · Rule triggered",
        `${target} was paused`,
        `${when} ${saved}`,
      );
    }
    case "failed":
      return header(
        "failed",
        "Spend Guardrails · Action failed",
        `Couldn’t pause ${target}`,
        action?.error ?? "Something went wrong. Nothing else was changed.",
      );
    case "cancelled":
      // The re-check's own words are the description, as on the idle panel (02.14).
      return header(
        "cancelled",
        "Spend Guardrails · Action cancelled",
        "Nothing was changed",
        action?.error ?? "Guardian called the rule off before it changed anything.",
      );
    case "closed":
      return header(
        "done",
        "Spend Guardrails · Resolved",
        insight.headline,
        insight.resolvedReason === "budget-raised" && insight.limitBefore !== null
          ? `The limit went from ${formatWholeMoney(insight.limitBefore)} to ${formatWholeMoney(input.budget.limit)}, so the forecast no longer reaches it.`
          : "Resolved. Nothing needs you.",
      );
  }
}

/** The three figures of the strip for each phase. */
export function budgetMetrics(input: BudgetReviewInput, phase: BudgetPhase): MetricStripItem[] {
  const { budget } = input;
  const left = budget.limit - budget.spentToDate;
  const spent = { label: "Spent", value: formatMoney(budget.spentToDate) };
  const second: MetricStripItem =
    left < 0
      ? { label: "Over by", value: formatMoney(-left), tone: "danger" }
      : { label: `Left of ${formatWholeMoney(budget.limit)}`, value: formatMoney(left) };
  const forecast = budget.forecastLimitReachedAt;
  // Without a run-out moment, where the month ends: short enough for the strip.
  const monthEnds = {
    label: "Month ends around",
    value: formatWholeMoney(Math.round(projectedSpendAtPeriodEnd(budget, input.now))),
  };

  switch (phase) {
    case "rule-on": {
      const at = triggerMoment(input);
      return [spent, second, { label: "Triggers around", value: at ? formatDayTime(at) : "—" }];
    }
    case "running": {
      const started = input.action?.steps[1]?.startedAt;
      return [spent, second, { label: "Started", value: started ? formatClock(started) : "—" }];
    }
    case "paused":
      return [
        spent,
        second,
        forecast ? { label: "Now runs out", value: formatDayTime(forecast) } : monthEnds,
      ];
    default:
      if (overBudget(budget)) {
        return [
          spent,
          second,
          { label: "Hard stop", value: budget.hardStopEnabled ? "On" : "Off" },
        ];
      }
      return [
        spent,
        second,
        forecast ? { label: "Runs out around", value: formatDayHalf(forecast) } : monthEnds,
      ];
  }
}
