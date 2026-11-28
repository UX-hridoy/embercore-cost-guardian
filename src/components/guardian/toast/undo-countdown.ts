/**
 * The time maths behind the undo countdown in a toast. Plain functions of
 * numbers, so they can be tested without a screen or a clock.
 *
 * Everything is worked out from the real deadline and the current time,
 * never by counting down a number of our own. A counter drifts when the
 * browser slows its timers in a background tab or while a toast is paused;
 * a deadline cannot.
 */

/** The period in which an action can be undone. Both ends come from the data. */
type UndoWindow = {
  /** When the action ran and the window opened (`executedAt`). */
  startedAt: Date;
  /** When undo stops being possible (`undoExpiresAt`). */
  expiresAt: Date;
};

const SECOND = 1000;
const MINUTE = 60 * SECOND;

/** Milliseconds from `now` until the window closes. Never below 0. */
function timeLeft(window: UndoWindow, now: number): number {
  const left = window.expiresAt.getTime() - now;
  return Number.isFinite(left) ? Math.max(0, left) : 0;
}

/**
 * How much of the window is left, from 100 (just opened) to 0 (closed).
 * A window with no length, or dates that cannot be read, counts as closed.
 */
function percentLeft(window: UndoWindow, now: number): number {
  const length = window.expiresAt.getTime() - window.startedAt.getTime();
  if (!Number.isFinite(length) || length <= 0) return 0;
  return Math.min(100, (timeLeft(window, now) / length) * 100);
}

/**
 * The time left as the countdown shows it: minutes and two-digit seconds,
 * "9:58". A started second counts as a whole one, so "0:01" is shown until
 * the window really closes and "0:00" only after.
 */
function formatCountdown(milliseconds: number): string {
  const seconds = Math.ceil(Math.max(0, milliseconds) / SECOND);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/**
 * The time left in words, for the one sentence a screen reader hears when
 * the toast appears: "about 10 minutes", "about 1 minute", "less than a
 * minute". Coarse on purpose; it is said once and not updated.
 */
function spokenTimeLeft(milliseconds: number): string {
  if (milliseconds < MINUTE) return "less than a minute";
  const minutes = Math.round(milliseconds / MINUTE);
  return `about ${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
}

/**
 * How long to wait before the shown time changes next: the part of a
 * second that is left, or a full second when exactly on one. With nothing
 * left it is 0. The last wait ends exactly when the window closes.
 */
function nextTickDelay(milliseconds: number): number {
  if (milliseconds <= 0) return 0;
  return milliseconds % SECOND || SECOND;
}

export { formatCountdown, nextTickDelay, percentLeft, spokenTimeLeft, timeLeft };
export type { UndoWindow };
