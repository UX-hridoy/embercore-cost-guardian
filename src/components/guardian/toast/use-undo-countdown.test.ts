import { act, renderHook } from "@testing-library/react";

import { useUndoCountdown } from "./use-undo-countdown";

const SECOND = 1000;
const MINUTE = 60 * SECOND;

const startedAt = new Date("2026-11-29T08:12:00.000Z");
const expiresAt = new Date("2026-11-29T08:22:00.000Z");
const tenMinutes = { startedAt, expiresAt };

/** Lets time pass and runs the timers that come due, as a visible, awake tab would. */
function pass(milliseconds: number) {
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(startedAt);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useUndoCountdown", () => {
  it("starts with the whole window left", () => {
    const { result } = renderHook(() => useUndoCountdown(tenMinutes, () => undefined));

    expect(result.current).toEqual({ millisecondsLeft: 10 * MINUTE, percentLeft: 100 });
  });

  it("returns nothing and sets no timer without a window", () => {
    const onExpire = vi.fn();
    const { result } = renderHook(() => useUndoCountdown(undefined, onExpire));

    expect(result.current).toBeNull();
    expect(vi.getTimerCount()).toBe(0);

    pass(11 * MINUTE);
    expect(onExpire).not.toHaveBeenCalled();
  });

  it("updates once a second", () => {
    const { result } = renderHook(() => useUndoCountdown(tenMinutes, () => undefined));

    pass(999);
    expect(result.current?.millisecondsLeft).toBe(10 * MINUTE);

    pass(1);
    expect(result.current?.millisecondsLeft).toBe(10 * MINUTE - SECOND);

    pass(SECOND);
    expect(result.current?.millisecondsLeft).toBe(10 * MINUTE - 2 * SECOND);
    expect(result.current?.percentLeft).toBeCloseTo(99.667, 2);
  });

  it("lines its updates up with the deadline when it starts part-way through a second", () => {
    vi.setSystemTime(startedAt.getTime() + 2 * SECOND + 600);
    const { result } = renderHook(() => useUndoCountdown(tenMinutes, () => undefined));

    expect(result.current?.millisecondsLeft).toBe(10 * MINUTE - 2600);

    pass(400);
    expect(result.current?.millisecondsLeft).toBe(10 * MINUTE - 3 * SECOND);
  });

  it("does not drift when timers are held back, as in a background tab or a paused toast", () => {
    const { result } = renderHook(() => useUndoCountdown(tenMinutes, () => undefined));

    pass(2 * SECOND);
    expect(result.current?.millisecondsLeft).toBe(10 * MINUTE - 2 * SECOND);

    /* Four minutes go by on the clock while no timer runs. */
    vi.setSystemTime(startedAt.getTime() + 4 * MINUTE + 2 * SECOND);
    expect(result.current?.millisecondsLeft).toBe(10 * MINUTE - 2 * SECOND);

    /* The next timer that does run reads the clock, not a counter. */
    pass(SECOND);
    expect(result.current?.millisecondsLeft).toBe(6 * MINUTE - 3 * SECOND);
    expect(result.current?.percentLeft).toBeCloseTo(59.5);
  });

  it("calls onExpire once, exactly when the window closes, and then stops", () => {
    const onExpire = vi.fn();
    const { result } = renderHook(() => useUndoCountdown(tenMinutes, onExpire));

    pass(10 * MINUTE - 1);
    expect(onExpire).not.toHaveBeenCalled();

    pass(1);
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(result.current).toEqual({ millisecondsLeft: 0, percentLeft: 0 });
    expect(vi.getTimerCount()).toBe(0);

    pass(MINUTE);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("expires at once for a window that has already closed", () => {
    vi.setSystemTime(expiresAt.getTime() + MINUTE);
    const onExpire = vi.fn();
    const { result } = renderHook(() => useUndoCountdown(tenMinutes, onExpire));

    expect(result.current).toEqual({ millisecondsLeft: 0, percentLeft: 0 });

    pass(0);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("calls the newest onExpire without restarting the countdown", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(({ onExpire }) => useUndoCountdown(tenMinutes, onExpire), {
      initialProps: { onExpire: first },
    });

    pass(5 * MINUTE);
    rerender({ onExpire: second });
    pass(5 * MINUTE);

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("follows a new window when the dates change", () => {
    const onExpire = vi.fn();
    const { result, rerender } = renderHook(({ window }) => useUndoCountdown(window, onExpire), {
      initialProps: { window: tenMinutes },
    });

    pass(MINUTE);
    const later = { startedAt, expiresAt: new Date(expiresAt.getTime() + 10 * MINUTE) };
    rerender({ window: later });
    expect(result.current?.millisecondsLeft).toBe(19 * MINUTE);

    pass(9 * MINUTE);
    expect(onExpire).not.toHaveBeenCalled();
  });

  it("clears its timer when it is removed", () => {
    const onExpire = vi.fn();
    const { unmount } = renderHook(() => useUndoCountdown(tenMinutes, onExpire));

    unmount();
    expect(vi.getTimerCount()).toBe(0);

    pass(11 * MINUTE);
    expect(onExpire).not.toHaveBeenCalled();
  });

  describe("with a given clock", () => {
    /** The data layer's demo clock: a year behind the browser, ticking at the same rate. */
    const YEAR = 365 * 24 * 60 * MINUTE;
    const demoClock = () => Date.now() - YEAR;

    beforeEach(() => {
      vi.setSystemTime(startedAt.getTime() + YEAR);
    });

    it("measures the window against the given clock, not the browser's", () => {
      const { result } = renderHook(() => useUndoCountdown(tenMinutes, () => undefined, demoClock));

      expect(result.current).toEqual({ millisecondsLeft: 10 * MINUTE, percentLeft: 100 });
    });

    it("counts down and expires on the given clock's deadline", () => {
      const onExpire = vi.fn();
      const { result } = renderHook(() => useUndoCountdown(tenMinutes, onExpire, demoClock));

      pass(4 * MINUTE);
      expect(result.current?.millisecondsLeft).toBe(6 * MINUTE);

      pass(6 * MINUTE - 1);
      expect(onExpire).not.toHaveBeenCalled();

      pass(1);
      expect(onExpire).toHaveBeenCalledTimes(1);
      expect(result.current).toEqual({ millisecondsLeft: 0, percentLeft: 0 });
    });

    it("does not drift when timers are held back", () => {
      const { result } = renderHook(() => useUndoCountdown(tenMinutes, () => undefined, demoClock));

      vi.setSystemTime(startedAt.getTime() + YEAR + 3 * MINUTE);
      pass(SECOND);

      expect(result.current?.millisecondsLeft).toBe(7 * MINUTE - SECOND);
    });

    it("reads the newest clock without restarting the countdown", () => {
      const { result, rerender } = renderHook(
        ({ now }) => useUndoCountdown(tenMinutes, () => undefined, now),
        { initialProps: { now: demoClock } },
      );

      pass(MINUTE);
      rerender({ now: () => Date.now() - YEAR });
      expect(vi.getTimerCount()).toBe(1);

      pass(SECOND);
      expect(result.current?.millisecondsLeft).toBe(9 * MINUTE - SECOND);
    });
  });
});
