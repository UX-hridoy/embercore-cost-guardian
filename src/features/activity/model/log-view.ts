/**
 * The Activity log as the page shows it (Figma 05.1): rows grouped by day,
 * newest first, each with who acted, the time, the message, its second
 * line and the money, formatted here, never in the data.
 */
import type { ActivityEvent } from "@/api";

import { formatActivityAmount, formatClock, formatDay, formatWeekday } from "../../shared/format";
import type { ActivityFilters, PeriodFilter, WhoFilter } from "./filters";

const DAY = 86_400_000;
const startOfDay = (time: number) => Math.floor(time / DAY) * DAY;

/** One row, as Activity Item takes it. */
export type LogItem = {
  id: string;
  time: string;
  dateTime: string;
  message: string;
  meta?: string;
  amount?: string;
  /** Where the row's finding opens, or null when it is about no finding. */
  href: string | null;
} & ({ actor: "guardian" | "system" } | { actor: "person"; initials: string });

export type LogDay = {
  /** "Today · Mon 24 Nov", "Sun 23 Nov". */
  label: string;
  /** The day for machines: "2025-11-24". */
  date: string;
  items: LogItem[];
};

/**
 * A person's badge letters, from the name in their address: its first
 * letter and the next consonant, as 05.1 draws them ("SM" for
 * sam@acme.ai, "MY" for maya@acme.ai, "PR" for priya@acme.ai). The data
 * has no full names, so these are a stand-in until a people service gives
 * initials.
 */
export function initialsOf(email: string): string {
  const name = (email.split("@")[0] ?? "").replace(/[^a-z]/gi, "").toLowerCase();
  const next = [...name.slice(1)].find((letter) => !"aeiou".includes(letter)) ?? name.charAt(1);
  return `${name.charAt(0)}${next}`.toUpperCase();
}

/** Where a row about a finding opens: the dashboard with the finding's review panel. */
export const findingHref = (insightId: string) =>
  `/cost-guardian?finding=${encodeURIComponent(insightId)}`;

/** One log row as Activity Item takes it. */
export function logItem(event: ActivityEvent, timeLabel = formatClock(event.timestamp)): LogItem {
  const base = {
    id: event.id,
    time: timeLabel,
    dateTime: event.timestamp,
    message: event.message,
    meta: event.detail ?? undefined,
    amount: event.amount
      ? formatActivityAmount(event.amount.usd, event.amount.per, event.amount.effect)
      : undefined,
    href: event.refs.insightId ? findingHref(event.refs.insightId) : null,
  };
  return event.actor === "guardian" || event.actor === "system"
    ? { ...base, actor: event.actor }
    : { ...base, actor: "person", initials: initialsOf(event.actor) };
}

/** The log in days, newest first. The events arrive newest first (contract section 6). */
export function logDays(events: readonly ActivityEvent[], now: number): LogDay[] {
  const today = startOfDay(now);
  const days: LogDay[] = [];
  for (const event of events) {
    const day = startOfDay(Date.parse(event.timestamp));
    const date = new Date(day).toISOString().slice(0, 10);
    let group = days.at(-1);
    if (group?.date !== date) {
      const label = day === today ? `Today · ${formatDay(day)}` : formatDay(day);
      group = { label, date, items: [] };
      days.push(group);
    }
    group.items.push(logItem(event));
  }
  return days;
}

/**
 * A notification's time (06.1): the clock for today ("08:04"), the
 * weekday for an earlier day ("Sun").
 */
export function notificationTime(timestamp: string, now: number): string {
  const day = startOfDay(Date.parse(timestamp));
  return day === startOfDay(now) ? formatClock(timestamp) : formatWeekday(timestamp).slice(0, 3);
}

/** Whose activity an empty log is about: "No activity from people today". */
const WHO_EMPTY: Record<WhoFilter, { from: string; detail: string }> = {
  all: {
    from: "",
    detail: "Everything Guardian, your team and the system do will be listed here.",
  },
  guardian: {
    from: " from Guardian",
    detail: "What Guardian notices, proposes and does will be listed here.",
  },
  people: {
    from: " from people",
    detail: "Nobody has approved, dismissed or changed anything yet.",
  },
  system: {
    from: " from the system",
    detail: "Snapshots, restarts and billing changes will be listed here.",
  },
};

const PERIOD_WORDS: Record<PeriodFilter, string> = {
  today: "today",
  "7d": "in the last 7 days",
  month: "this month",
};

/** What the log says when the filters match nothing (05.2): "No activity from people today". */
export function emptyMessage(filters: ActivityFilters): { title: string; detail: string } {
  const words = WHO_EMPTY[filters.who];
  return {
    title: `No activity${words.from} ${PERIOD_WORDS[filters.period]}`,
    detail: words.detail,
  };
}
