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
 * With no `window` it does nothing and returns `null`.
 */
function useUndoCountdown(
  window: UndoWindow | undefined,
  onExpire: () => void,
): UndoCountdown | null {
  const [now, setNow] = useState(() => Date.now());
  const expire = useEffectEvent(onExpire);

  const startedAt = window?.startedAt.getTime();
  const expiresAt = window?.expiresAt.getTime();

  useEffect(() => {
    if (startedAt === undefined || expiresAt === undefined) return;

    const current = { startedAt: new Date(startedAt), expiresAt: new Date(expiresAt) };
    let timer: ReturnType<typeof setTimeout>;

    const update = () => {
      const time = Date.now();
      setNow(time);

      const left = timeLeft(current, time);
      if (left <= 0) {
        expire();
        return;
      }
      timer = setTimeout(update, nextTickDelay(left));
    };

    timer = setTimeout(update, nextTickDelay(timeLeft(current, Date.now())));
    return () => clearTimeout(timer);
  }, [startedAt, expiresAt]);

  if (!window) return null;

  return {
    millisecondsLeft: timeLeft(window, now),
    percentLeft: percentLeft(window, now),
  };
}

export { useUndoCountdown };
export type { UndoCountdown };
