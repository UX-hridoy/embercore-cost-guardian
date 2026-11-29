/**
 * The choices of the Snooze menu (board 06.1, "Hide until"), each with the
 * exact moment it ends: "In 1 hour · 09:04", "Tomorrow morning · Tue
 * 08:00", "In 1 week · Mon 1 Dec".
 */
import { formatClock, formatDay, formatDayTime } from "../../shared/format";

export type SnoozeOption = { label: string; until: string; when: string };

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** "Tomorrow morning" starts at 08:00, the time the screens use for the start of a working day. */
const MORNING_HOUR = 8;

export function snoozeOptions(now: number): SnoozeOption[] {
  const inHour = now + HOUR;
  const tomorrow = Math.floor(now / DAY) * DAY + DAY + MORNING_HOUR * HOUR;
  const inWeek = now + 7 * DAY;
  return [
    { label: "In 1 hour", until: new Date(inHour).toISOString(), when: formatClock(inHour) },
    {
      label: "Tomorrow morning",
      until: new Date(tomorrow).toISOString(),
      when: formatDayTime(tomorrow),
    },
    { label: "In 1 week", until: new Date(inWeek).toISOString(), when: formatDay(inWeek) },
  ];
}
