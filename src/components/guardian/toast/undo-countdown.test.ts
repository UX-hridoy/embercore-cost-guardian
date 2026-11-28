import {
  formatCountdown,
  nextTickDelay,
  percentLeft,
  spokenTimeLeft,
  timeLeft,
} from "./undo-countdown";

const startedAt = new Date("2026-11-29T08:12:00.000Z");
const expiresAt = new Date("2026-11-29T08:22:00.000Z");
const tenMinutes = { startedAt, expiresAt };
const start = startedAt.getTime();

const SECOND = 1000;
const MINUTE = 60 * SECOND;

describe("timeLeft", () => {
  it("is the time from now to the deadline", () => {
    expect(timeLeft(tenMinutes, start)).toBe(10 * MINUTE);
    expect(timeLeft(tenMinutes, start + 2 * SECOND)).toBe(9 * MINUTE + 58 * SECOND);
  });

  it("is 0 at the deadline and never negative after it", () => {
    expect(timeLeft(tenMinutes, expiresAt.getTime())).toBe(0);
    expect(timeLeft(tenMinutes, expiresAt.getTime() + MINUTE)).toBe(0);
  });

  it("is 0 for a date that cannot be read", () => {
    expect(timeLeft({ startedAt, expiresAt: new Date("not a date") }, start)).toBe(0);
  });
});

describe("percentLeft", () => {
  it("goes from 100 when the window opens to 0 when it closes", () => {
    expect(percentLeft(tenMinutes, start)).toBe(100);
    expect(percentLeft(tenMinutes, start + 5 * MINUTE)).toBe(50);
    expect(percentLeft(tenMinutes, start + 9 * MINUTE)).toBeCloseTo(10);
    expect(percentLeft(tenMinutes, expiresAt.getTime())).toBe(0);
  });

  it("stays inside 0 to 100 before the window opens and after it closes", () => {
    expect(percentLeft(tenMinutes, start - MINUTE)).toBe(100);
    expect(percentLeft(tenMinutes, expiresAt.getTime() + MINUTE)).toBe(0);
  });

  it("counts a window with no length, or dates the wrong way round, as closed", () => {
    expect(percentLeft({ startedAt, expiresAt: startedAt }, start)).toBe(0);
    expect(percentLeft({ startedAt: expiresAt, expiresAt: startedAt }, start)).toBe(0);
  });

  it("counts dates that cannot be read as closed", () => {
    expect(percentLeft({ startedAt: new Date("not a date"), expiresAt }, start)).toBe(0);
  });
});

describe("formatCountdown", () => {
  it("shows minutes and two-digit seconds", () => {
    expect(formatCountdown(10 * MINUTE)).toBe("10:00");
    expect(formatCountdown(9 * MINUTE + 58 * SECOND)).toBe("9:58");
    expect(formatCountdown(65 * SECOND)).toBe("1:05");
    expect(formatCountdown(9 * SECOND)).toBe("0:09");
  });

  it("counts a started second as a whole one", () => {
    expect(formatCountdown(9 * MINUTE + 57 * SECOND + 1)).toBe("9:58");
    expect(formatCountdown(1)).toBe("0:01");
  });

  it("shows 0:00 only when nothing is left", () => {
    expect(formatCountdown(0)).toBe("0:00");
    expect(formatCountdown(-5 * SECOND)).toBe("0:00");
  });
});

describe("spokenTimeLeft", () => {
  it("rounds to whole minutes", () => {
    expect(spokenTimeLeft(10 * MINUTE)).toBe("about 10 minutes");
    expect(spokenTimeLeft(9 * MINUTE + 58 * SECOND)).toBe("about 10 minutes");
    expect(spokenTimeLeft(4 * MINUTE + 20 * SECOND)).toBe("about 4 minutes");
  });

  it("uses the singular for one minute", () => {
    expect(spokenTimeLeft(MINUTE)).toBe("about 1 minute");
    expect(spokenTimeLeft(80 * SECOND)).toBe("about 1 minute");
  });

  it("says less than a minute under 60 seconds", () => {
    expect(spokenTimeLeft(59 * SECOND)).toBe("less than a minute");
    expect(spokenTimeLeft(0)).toBe("less than a minute");
  });
});

describe("nextTickDelay", () => {
  it("waits for the rest of the current second", () => {
    expect(nextTickDelay(9 * MINUTE + 57 * SECOND + 400)).toBe(400);
  });

  it("waits a full second when exactly on one", () => {
    expect(nextTickDelay(9 * MINUTE + 58 * SECOND)).toBe(SECOND);
  });

  it("ends the last wait exactly at the deadline", () => {
    expect(nextTickDelay(SECOND)).toBe(SECOND);
    expect(nextTickDelay(250)).toBe(250);
  });

  it("does not wait when nothing is left", () => {
    expect(nextTickDelay(0)).toBe(0);
    expect(nextTickDelay(-SECOND)).toBe(0);
  });
});
