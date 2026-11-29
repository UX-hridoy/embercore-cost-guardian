/**
 * Which activity rows are notifications, and which are unread (board
 * 06.1, Notifications). The frame's annotations do not say, so the rule
 * from the 5e card applies: the last day's rows by Guardian and by people
 * (not the system's confirmations), newest first; a row is unread until
 * the popover has been opened after it arrived, or "Mark all read" is
 * pressed. Nothing is stored beyond the browser tab.
 */
import type { ActivityEvent } from "@/api";

import { logItem, notificationTime, type LogItem } from "../activity/model/log-view";

const DAY = 86_400_000;

/** How many notifications the popover lists; "View all activity" leads to the rest. */
export const NOTIFICATIONS_SHOWN = 3;

/** The last day's rows by Guardian and people, newest first. */
export function notificationEvents(events: readonly ActivityEvent[], now: number): ActivityEvent[] {
  return events.filter(
    (event) => event.actor !== "system" && Date.parse(event.timestamp) > now - DAY,
  );
}

/** How many notifications arrived after the person last looked (`seenAt`, null: never). */
export function unreadCount(events: readonly ActivityEvent[], seenAt: number | null): number {
  return seenAt === null
    ? events.length
    : events.filter((event) => Date.parse(event.timestamp) > seenAt).length;
}

/** The rows the popover shows, as Activity Items take them, with 06.1's short times. */
export function notificationItems(events: readonly ActivityEvent[], now: number): LogItem[] {
  return events
    .slice(0, NOTIFICATIONS_SHOWN)
    .map((event) => logItem(event, notificationTime(event.timestamp, now)));
}

/** The bell's name for screen readers: "Notifications, 3 unread". */
export function bellLabel(unread: number): string {
  return unread ? `Notifications, ${unread} unread` : "Notifications";
}
