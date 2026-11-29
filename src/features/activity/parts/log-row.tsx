import { ActivityItem } from "@/components/guardian/activity-item/activity-item";

import type { LogItem } from "../model/log-view";

/**
 * One activity row, drawn by Activity Item: Guardian and the system with
 * their icon, a person with their initials. Used by the Activity page and
 * the Notifications popover.
 */
export function LogRow({ item }: { item: LogItem }) {
  const shared = {
    time: item.time,
    dateTime: item.dateTime,
    message: item.message,
    meta: item.meta,
    amount: item.amount,
    // A row about a finding opens it in the review panel.
    href: item.href ?? undefined,
  };
  return item.actor === "person" ? (
    <ActivityItem {...shared} actor="person" initials={item.initials} />
  ) : (
    <ActivityItem {...shared} actor={item.actor} />
  );
}
