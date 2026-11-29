"use client";

import { useEffect, useEffectEvent, useState } from "react";

import { nextTickDelay, percentLeft, timeLeft, type UndoWindow } from "./undo-countdown";

/** What the countdown shows right now. */
type UndoCountdown = {
  /** Milliseconds until undo stops being possible. */
  millisecondsLeft: number;
  /** How much of the window is left, 100 to 0, for the meter. */
  percentLeft: number;
};

/**
 * Follows an undo window in real time. It returns the time left, updated
 * once a second, and calls `onExpire` once when the window closes.
 *
 * Each update reads the clock again and compares it with the deadline, so
 * a slow or paused timer can make an update late but never wrong. Hovering
 * a toast pauses the toast library's own timer; this one keeps going,
 * because the real undo window does not stop for a hover.
 *
 * `now` is the clock the window's dates are measured on, in milliseconds.
 * It defaults to the browser's clock; pass the data layer's clock when the
 * dates come from it, so the countdown needs no adjustment. Only the time
 * left matters, so both clocks tick at the same rate and the countdown
 * still shows the real time left to the deadline.
 *
 * With no `window` it does nothing and returns `null`.
 */
function useUndoCountdown(
  window: UndoWindow | undefined,
  onExpire: () => void,
  now: () => number = Date.now,
): UndoCountdown | null {
  const [time, setTime] = useState(() => now());
  const expire = useEffectEvent(onExpire);
  /** Reads the newest clock without restarting the countdown when its identity changes. */
  const readClock = useEffectEvent(() => now());

  const startedAt = window?.startedAt.getTime();
  const expiresAt = window?.expiresAt.getTime();

  useEffect(() => {
    if (startedAt === undefined || expiresAt === undefined) return;

    const current = { startedAt: new Date(startedAt), expiresAt: new Date(expiresAt) };
    let timer: ReturnType<typeof setTimeout>;

    const update = () => {
      const reading = readClock();
      setTime(reading);

      const left = timeLeft(current, reading);
      if (left <= 0) {
        expire();
        return;
      }
      timer = setTimeout(update, nextTickDelay(left));
    };

    timer = setTimeout(update, nextTickDelay(timeLeft(current, readClock())));
    return () => clearTimeout(timer);
  }, [startedAt, expiresAt]);

  if (!window) return null;

  return {
    millisecondsLeft: timeLeft(window, time),
    percentLeft: percentLeft(window, time),
  };
}

export { useUndoCountdown };
export type { UndoCountdown };
