/**
 * The Activity page's filters (Figma 05.1, 05.2): who acted (the tabs All,
 * Guardian, People, System) and over what period (the select). Both live
 * in the address (`?who=people&period=today`), so a filtered log can be
 * linked and the back button returns to the previous filter. The defaults,
 * All and Last 7 days, are left out of the address.
 */
import type { ActivityActorGroup, ActivityFilter } from "@/api";

export type WhoFilter = "all" | ActivityActorGroup;
export type PeriodFilter = "today" | "7d" | "month";

export type ActivityFilters = { who: WhoFilter; period: PeriodFilter };

export const WHO_PARAM = "who";
export const PERIOD_PARAM = "period";

export const DEFAULT_FILTERS: ActivityFilters = { who: "all", period: "7d" };

export const WHO_TABS: { value: WhoFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "guardian", label: "Guardian" },
  { value: "people", label: "People" },
  { value: "system", label: "System" },
];

export const PERIOD_OPTIONS: { value: PeriodFilter; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "month", label: "This month" },
];

const isWho = (value: string | null): value is WhoFilter =>
  WHO_TABS.some((tab) => tab.value === value);
const isPeriod = (value: string | null): value is PeriodFilter =>
  PERIOD_OPTIONS.some((option) => option.value === value);

/** The filters an address asks for; anything unknown falls back to the default. */
export function filtersFromParams(params: URLSearchParams): ActivityFilters {
  const who = params.get(WHO_PARAM);
  const period = params.get(PERIOD_PARAM);
  return {
    who: isWho(who) ? who : DEFAULT_FILTERS.who,
    period: isPeriod(period) ? period : DEFAULT_FILTERS.period,
  };
}

/** The address for new filters, keeping every other parameter (`?scenario=`). */
export function filtersHref(current: URLSearchParams, filters: ActivityFilters): string {
  const params = new URLSearchParams(current.toString());
  for (const [key, value, fallback] of [
    [WHO_PARAM, filters.who, DEFAULT_FILTERS.who],
    [PERIOD_PARAM, filters.period, DEFAULT_FILTERS.period],
  ] as const) {
    if (value === fallback) params.delete(key);
    else params.set(key, value);
  }
  const query = params.toString();
  return query ? `?${query}` : "?";
}

export const isDefault = (filters: ActivityFilters) =>
  filters.who === DEFAULT_FILTERS.who && filters.period === DEFAULT_FILTERS.period;

const DAY = 86_400_000;
const startOfDay = (time: number) => Math.floor(time / DAY) * DAY;

/**
 * The first moment of a period, on the data layer's clock (UTC): today
 * from midnight, the last 7 days from midnight six days ago (today and
 * the six before), this month from its first day. Whole days keep the
 * value steady through the day, so the log is not fetched again each
 * second.
 */
export function periodStart(period: PeriodFilter, now: number): number {
  const today = startOfDay(now);
  if (period === "today") return today;
  if (period === "7d") return today - 6 * DAY;
  const date = new Date(now);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
}

/** The API filter for the page's filters (contract section 6): who acted and since when. */
export function apiFilter(filters: ActivityFilters, now: number): ActivityFilter {
  return {
    ...(filters.who === "all" ? {} : { actor: filters.who }),
    since: new Date(periodStart(filters.period, now)).toISOString(),
  };
}
