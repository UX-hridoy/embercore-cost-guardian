/**
 * The one clock of the mock backend. The demo is set at a fixed moment
 * (data contract, section 0) and moves forward with real time, so a
 * countdown or an action in progress behaves as it would live. Tests use a
 * fake clock they move by hand, so the simulated agent is deterministic.
 */

/** Monday 24 November 2025, 08:04 UTC: the moment every mock scenario starts. */
export const DEMO_START = Date.UTC(2025, 10, 24, 8, 4);

/** Something that tells the time, in milliseconds since 1970 (like `Date.now()`). */
export interface Clock {
  now(): number;
}

/** A clock that can be set and moved by hand, for tests and demos. */
export interface ControllableClock extends Clock {
  /** Jumps to a moment. */
  set(time: number): void;
  /** Moves forward by some milliseconds. */
  advance(milliseconds: number): void;
}

/**
 * The demo clock: `start` plus the real time that has passed since the
 * clock was made. Making a new one (choosing a scenario) starts again.
 */
export function createDemoClock(start = DEMO_START, realNow: () => number = Date.now): Clock {
  const origin = realNow();
  return { now: () => start + (realNow() - origin) };
}

/** A clock that only moves when told to. */
export function createFakeClock(start = DEMO_START): ControllableClock {
  let time = start;
  return {
    now: () => time,
    set: (next) => {
      time = next;
    },
    advance: (milliseconds) => {
      time += milliseconds;
    },
  };
}
