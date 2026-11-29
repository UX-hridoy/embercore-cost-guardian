/**
 * The budget as the contract describes it at a moment: spend, spend per
 * resource, money saved, the burn rate, the forecast and daily spend, all
 * worked out from the clock and the machines' billed time.
 */
import type { Budget, WeeklySaving } from "../schemas";
import { undoTimelineFor } from "./agent";
import {
  billedBetween,
  distributeCents,
  hourlyCost,
  isRunningAt,
  roundToCent,
  toDollars,
} from "./billing";
import type { BudgetRecord, InstanceRecord, MockState } from "./state";
import { resourceOf, timelineOf } from "./views";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
/** Forecast times are straight-line estimates, so they are given to the nearest 15 minutes. */
const FORECAST_ROUNDING_MS = 15 * MINUTE;

const iso = (time: number) => new Date(time).toISOString();

/** Rounds a forecast moment to the nearest 15 minutes. */
const roundForecast = (time: number) =>
  Math.round(time / FORECAST_ROUNDING_MS) * FORECAST_ROUNDING_MS;

/** The project a budget covers, from its scope ("project:llm-research"). */
const projectOf = (scope: string) => scope.replace(/^project:/, "");

/** The machines a budget covers. */
const machinesIn = (state: MockState, record: BudgetRecord) =>
  [...state.instances.values()].filter(
    (machine) => machine.instance.project === projectOf(record.budget.scope),
  );

/** Spend before the scenario started, in cents: the finished days and today so far. */
const centsAtStart = (record: BudgetRecord) =>
  record.pastDaysCents.reduce((sum, cents) => sum + cents, 0) + record.todayAtStartCents;

/**
 * The exact spend at a moment, in dollars, not rounded: what a budget rule's
 * trigger is compared with.
 */
export function spendAt(state: MockState, record: BudgetRecord, time: number): number {
  const billed = machinesIn(state, record).reduce(
    (sum, machine) => sum + billedBetween(machine, state.startedAt, time),
    0,
  );
  return centsAtStart(record) / 100 + billed;
}

/**
 * Money saved by stops completed since the scenario started, between two
 * moments: each saves its `savingsPerDay` (net of snapshot storage) while
 * its machines stay stopped. Stops before the start are in the given weeks.
 */
function savedBetween(
  state: MockState,
  machines: readonly InstanceRecord[],
  from: number,
  to: number,
): number {
  const ids = new Set(machines.map((machine) => machine.instance.id));
  let saved = 0;
  for (const record of state.actions.values()) {
    const timeline = timelineOf(state, record);
    if (!timeline || timeline.outcome.kind !== "completed") continue;
    const { stoppedAt } = timeline.outcome;
    if (stoppedAt < state.startedAt || !record.instanceIds.some((id) => ids.has(id))) continue;
    const undo = undoTimelineFor(record);
    const restartedAt = undo?.restartedAt ?? Number.POSITIVE_INFINITY;
    const start = Math.max(stoppedAt, from);
    const end = Math.min(restartedAt, to);
    if (end > start) saved += (record.action.savingsPerDay * (end - start)) / DAY;
  }
  return saved;
}

/** Money saved per week of the period up to `now`: the given weeks plus stops since the start. */
export function savedByWeek(state: MockState, record: BudgetRecord, now: number): WeeklySaving[] {
  const periodStart = Date.parse(record.budget.periodStart);
  const weeks = Math.floor((now - periodStart) / WEEK) + 1;
  const machines = machinesIn(state, record);
  return Array.from({ length: Math.max(weeks, record.savedByWeekCents.length) }, (_, index) => {
    const from = periodStart + index * WEEK;
    const live = savedBetween(state, machines, from, Math.min(from + WEEK, now));
    const cents = (record.savedByWeekCents[index] ?? 0) + Math.round(live * 100);
    return { weekStart: iso(from).slice(0, 10), amount: toDollars(cents) };
  });
}

/**
 * Spend of each day of the period up to `now`, in cents: the finished days
 * before the scenario started, then the billed time of each day since.
 */
function dailyCents(
  record: BudgetRecord,
  machines: readonly InstanceRecord[],
  startedAt: number,
  now: number,
) {
  const periodStart = Date.parse(record.budget.periodStart);
  const firstLive = record.pastDaysCents.length;
  const lastDay = Math.floor((now - periodStart) / DAY);
  const days = [...record.pastDaysCents];
  for (let day = firstLive; day <= Math.max(firstLive, lastDay); day += 1) {
    const from = Math.max(periodStart + day * DAY, startedAt);
    const to = Math.min(periodStart + (day + 1) * DAY, now);
    const billed = machines.reduce((sum, machine) => sum + billedBetween(machine, from, to), 0);
    days.push((day === firstLive ? record.todayAtStartCents : 0) + Math.round(billed * 100));
  }
  return days;
}

/** A budget as the contract describes it, at `now`. */
export function budgetView(state: MockState, record: BudgetRecord, now: number): Budget {
  const { budget } = record;
  const machines = machinesIn(state, record);

  // Spend per day; the period total is their sum, so the chart and the total agree to the cent.
  const days = dailyCents(record, machines, state.startedAt, now);
  const spentCents = days.reduce((sum, cents) => sum + cents, 0);
  const spentToDate = toDollars(spentCents);
  const accruedCents = spentCents - centsAtStart(record);

  // What each resource was billed since the scenario started, split so the list adds up exactly.
  const accrued = new Map<string, number>();
  for (const machine of machines) {
    const id = resourceOf(machine);
    accrued.set(id, (accrued.get(id) ?? 0) + billedBetween(machine, state.startedAt, now));
  }
  const ids = [...new Set([...Object.keys(record.ledgerCents), ...accrued.keys()])];
  const shares = distributeCents(
    accruedCents,
    ids.map((id) => accrued.get(id) ?? 0),
  );
  const spendByResource = ids
    .map((id, index) => ({
      resourceId: id,
      cents: (record.ledgerCents[id] ?? 0) + (shares[index] ?? 0),
    }))
    .filter((entry) => entry.cents > 0)
    .sort((a, b) => b.cents - a.cents || a.resourceId.localeCompare(b.resourceId))
    .map((entry) => ({ resourceId: entry.resourceId, amount: toDollars(entry.cents) }));

  const weeks = savedByWeek(state, record, now);
  const savedThisPeriod = toDollars(
    weeks.reduce((sum, week) => sum + Math.round(week.amount * 100), 0),
  );

  const burnRatePerHour = roundToCent(
    machines.reduce(
      (sum, machine) => sum + (isRunningAt(machine, now) ? hourlyCost(machine) : 0),
      0,
    ),
  );

  // No budget, no forecast (edge case C1).
  const periodStart = Date.parse(budget.periodStart);
  const periodEnd = periodStart + budget.periodDays * DAY;
  let forecastLimitReachedAt: string | null = null;
  if (budget.limit !== null) {
    const left = budget.limit - spentToDate;
    if (left <= 0) {
      forecastLimitReachedAt = iso(now);
    } else if (burnRatePerHour > 0) {
      const reach = now + (left / burnRatePerHour) * HOUR;
      if (reach < periodEnd) forecastLimitReachedAt = iso(roundForecast(reach));
    }
  }

  const dailySpend = days.map((cents, index) => ({
    date: iso(periodStart + index * DAY).slice(0, 10),
    amount: toDollars(cents),
    complete: index < days.length - 1,
  }));

  return {
    ...budget,
    spentToDate,
    burnRatePerHour,
    forecastLimitReachedAt,
    spendByResource,
    savedThisPeriod,
    dailySpend,
  };
}
