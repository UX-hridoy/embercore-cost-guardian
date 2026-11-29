import {
  NO_VALUE,
  formatActivityAmount,
  formatRoundedMoney,
  formatAroundMoney,
  formatClock,
  formatIsoDate,
  formatCountdown,
  formatDay,
  formatDayTime,
  formatDuration,
  formatEstimate,
  formatForecastPhrase,
  formatGigabytes,
  formatMegabytesPerSecond,
  formatMoney,
  formatMultiplier,
  formatPercent,
  formatRate,
  formatRelative,
  formatUpTo,
  formatWholeMoney,
  formatWeekday,
  formatMonth,
  formatMonthDay,
  formatMonthYear,
  formatDayHalf,
  formatCountWord,
  formatCount,
  formatGpuModel,
  formatFirstName,
  formatNumber,
  formatDate,
  formatAge,
  formatDayName,
} from "./format";

const NOW = Date.UTC(2025, 10, 24, 8, 4);
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const notFinite = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];

describe("formatMoney", () => {
  it("shows cents below $100,000", () => {
    expect(formatMoney(8240)).toBe("$8,240.00");
    expect(formatMoney(214.2)).toBe("$214.20");
    expect(formatMoney(99_999.99)).toBe("$99,999.99");
  });
  it("shows whole dollars from $100,000", () => {
    expect(formatMoney(100_000)).toBe("$100,000");
    expect(formatMoney(1_215_000.4)).toBe("$1,215,000");
    expect(formatMoney(99_999.996)).toBe("$100,000");
  });
  it("never prints -$0.00, keeps a real negative sign", () => {
    expect(formatMoney(0)).toBe("$0.00");
    expect(formatMoney(-0)).toBe("$0.00");
    expect(formatMoney(-0.004)).toBe("$0.00");
    expect(formatMoney(-12)).toBe("-$12.00");
  });
  it.each(notFinite)("shows %s as an em dash", (value) => {
    expect(formatMoney(value)).toBe(NO_VALUE);
  });
});

describe("rates and honest words", () => {
  it("formats rates per hour and per day", () => {
    expect(formatRate(8.97, "hr")).toBe("$8.97/hr");
    expect(formatRate(214.88, "day")).toBe("$214.88/day");
    expect(formatRate(41.8, "day", { spaced: true })).toBe("$41.80 / day");
    expect(formatRate(Number.NaN, "hr")).toBe(NO_VALUE);
  });
  it("always says 'up to' for a saving", () => {
    expect(formatUpTo(214.88)).toBe("up to $214.88/day");
    expect(formatUpTo(214.88, "day", { spaced: true })).toBe("up to $214.88 / day");
    expect(formatUpTo(Number.POSITIVE_INFINITY)).toBe(NO_VALUE);
  });
  it("always says 'around' for a forecast amount, in whole dollars", () => {
    expect(formatAroundMoney(558.2)).toBe("around $558");
    expect(formatAroundMoney(748.8, { capitalize: true })).toBe("Around $749");
    expect(formatAroundMoney(22_789.9)).toBe("around $22,790");
    expect(formatAroundMoney(-0.2)).toBe("around $0");
    expect(formatAroundMoney(Number.NaN)).toBe(NO_VALUE);
  });
});

describe("formatPercent and formatMultiplier", () => {
  it("formats shares", () => {
    expect(formatPercent(82.4)).toBe("82%");
    expect(formatPercent(0)).toBe("0%");
    expect(formatPercent(-0.2)).toBe("0%");
    expect(formatPercent(100)).toBe("100%");
    expect(formatPercent(120)).toBe("120%");
    expect(formatPercent(82.44, 1)).toBe("82.4%");
    expect(formatPercent(Number.NaN)).toBe(NO_VALUE);
  });
  it("formats multiples with one decimal", () => {
    expect(formatMultiplier(2.2464)).toBe("2.2×");
    expect(formatMultiplier(0.8986)).toBe("0.9×");
    expect(formatMultiplier(0)).toBe("0.0×");
    expect(formatMultiplier(-0.01)).toBe("0.0×");
    expect(formatMultiplier(Number.POSITIVE_INFINITY)).toBe(NO_VALUE);
  });
});

describe("times and days, in UTC", () => {
  const jobEnded = "2025-11-23T08:10:00Z";
  it("formats clock times, days and day-times", () => {
    expect(formatClock(jobEnded)).toBe("08:10");
    expect(formatClock(Date.UTC(2025, 10, 26, 0, 30))).toBe("00:30");
    expect(formatDay(NOW)).toBe("Mon 24 Nov");
    expect(formatDay("2025-12-03T00:00:00Z")).toBe("Wed 3 Dec");
    expect(formatDayTime(jobEnded)).toBe("Sun 08:10");
  });
  it("shows an unreadable time as an em dash", () => {
    expect(formatClock("not a date")).toBe(NO_VALUE);
    expect(formatDay(Number.NaN)).toBe(NO_VALUE);
    expect(formatDayTime(Number.POSITIVE_INFINITY)).toBe(NO_VALUE);
  });
  it("words a forecast loosely", () => {
    expect(formatForecastPhrase("2025-11-26T16:30:00Z", NOW)).toBe("Wednesday afternoon");
    expect(formatForecastPhrase("2025-11-26T00:30:00Z", NOW)).toBe("Wednesday night");
    expect(formatForecastPhrase("2025-11-24T18:00:00Z", NOW)).toBe("this evening");
    expect(formatForecastPhrase("2025-11-24T23:00:00Z", NOW)).toBe("tonight");
    expect(formatForecastPhrase("2025-11-25T09:00:00Z", NOW)).toBe("tomorrow morning");
    expect(formatForecastPhrase("2025-12-03T09:00:00Z", NOW)).toBe("Wed 3 Dec");
    expect(formatForecastPhrase(Number.NaN, NOW)).toBe(NO_VALUE);
  });
});

describe("durations", () => {
  it("formats lengths of time", () => {
    expect(formatDuration(0)).toBe("0 s");
    expect(formatDuration(40 * SECOND)).toBe("40 s");
    expect(formatDuration(112 * SECOND)).toBe("1 min 52 s");
    expect(formatDuration(168 * SECOND)).toBe("2 min 48 s");
    expect(formatDuration(2 * MINUTE)).toBe("2 min");
    expect(formatDuration(23.9 * HOUR)).toBe("24 h");
    expect(formatDuration(-5 * SECOND)).toBe("0 s");
    expect(formatDuration(Number.NaN)).toBe(NO_VALUE);
  });
  it("formats estimates, never exact", () => {
    expect(formatEstimate(4)).toBe("a few seconds");
    expect(formatEstimate(120)).toBe("about 2 min");
    expect(formatEstimate(60)).toBe("about 1 min");
    expect(formatEstimate(185, "long")).toBe("about 3 minutes");
    expect(formatEstimate(60, "long")).toBe("about 1 minute");
    expect(formatEstimate(30)).toBe("about 30 s");
    expect(formatEstimate(Number.NaN)).toBe(NO_VALUE);
  });
  it("formats the undo countdown, rounding a started second up", () => {
    expect(formatCountdown(598 * SECOND)).toBe("9:58");
    expect(formatCountdown(10 * MINUTE)).toBe("10:00");
    expect(formatCountdown(1)).toBe("0:01");
    expect(formatCountdown(0)).toBe("0:00");
    expect(formatCountdown(-500)).toBe("0:00");
    expect(formatCountdown(Number.NaN)).toBe(NO_VALUE);
  });
});

describe("formatRelative", () => {
  it("says how long ago, taking now from its argument", () => {
    expect(formatRelative(NOW - 12 * MINUTE, NOW)).toBe("12 minutes ago");
    expect(formatRelative(NOW - 40 * SECOND, NOW)).toBe("40 seconds ago");
    expect(formatRelative(NOW - MINUTE, NOW)).toBe("1 minute ago");
    expect(formatRelative(NOW - 3 * HOUR, NOW)).toBe("3 hours ago");
    expect(formatRelative(NOW - 3 * 24 * HOUR, NOW)).toBe("3 days ago");
    expect(formatRelative(NOW - 200, NOW)).toBe("just now");
  });
  it("has a short style for tight cells", () => {
    expect(formatRelative(NOW - 12 * MINUTE, NOW, "short")).toBe("12 min ago");
    expect(formatRelative("2025-11-23T08:12:00Z", NOW, "short")).toBe("24 h ago");
    expect(formatRelative(NOW - 40 * SECOND, NOW, "short")).toBe("40 s ago");
  });
  it("reads a future moment as 'in …' and an unreadable one as an em dash", () => {
    expect(formatRelative(NOW + 5 * MINUTE, NOW, "short")).toBe("in 5 min");
    expect(formatRelative(Number.NaN, NOW)).toBe(NO_VALUE);
  });
});

describe("rates and sizes of data", () => {
  it("formats MB/s and GB as the evidence table shows them", () => {
    expect(formatMegabytesPerSecond(0.1)).toBe("0.1 MB/s");
    expect(formatMegabytesPerSecond(4.2)).toBe("4.2 MB/s");
    expect(formatMegabytesPerSecond(38.4)).toBe("38 MB/s");
    expect(formatMegabytesPerSecond(-1)).toBe("0 MB/s");
    expect(formatGigabytes(1.2)).toBe("1.2 GB");
    expect(formatGigabytes(80)).toBe("80 GB");
    expect(formatGigabytes(Number.NaN)).toBe(NO_VALUE);
    expect(formatMegabytesPerSecond(Number.POSITIVE_INFINITY)).toBe(NO_VALUE);
  });
});

describe("dashboard formats", () => {
  it("writes whole-dollar limits without cents", () => {
    expect(formatWholeMoney(10000)).toBe("$10,000");
    expect(formatWholeMoney(9512.5)).toBe("$9,512.50");
    expect(formatWholeMoney(Number.NaN)).toBe(NO_VALUE);
  });

  it("writes weekdays, months and reset dates", () => {
    expect(formatWeekday("2025-11-23T08:10:00Z")).toBe("Sunday");
    expect(formatMonth("2025-11-01T00:00:00Z")).toBe("November");
    expect(formatMonthDay("2025-12-01T00:00:00Z")).toBe("Dec 1");
    expect(formatMonthDay("nonsense")).toBe(NO_VALUE);
  });

  it("writes a forecast as a weekday and half a day", () => {
    expect(formatDayHalf("2025-11-26T16:30:00Z")).toBe("Wed PM");
    expect(formatDayHalf("2025-11-27T02:40:00Z")).toBe("Thu AM");
  });

  it("writes small counts in words and counts with nouns", () => {
    expect(formatCountWord(4.3)).toBe("four");
    expect(formatCountWord(12)).toBe("12");
    expect(formatCount(1, "action")).toBe("1 action");
    expect(formatCount(12, "GPU")).toBe("12 GPUs");
  });

  it("shortens GPU models and finds first names", () => {
    expect(formatGpuModel("A100-80GB")).toBe("A100");
    expect(formatGpuModel("H100")).toBe("H100");
    expect(formatFirstName("sam@acme.ai")).toBe("Sam");
    expect(formatFirstName("maya.lee@acme.ai")).toBe("Maya");
  });
});

describe("formats added for the dashboard states and the findings page", () => {
  it("writes counts with thousands separators", () => {
    expect(formatNumber(1217)).toBe("1,217");
    expect(formatNumber(5)).toBe("5");
    expect(formatNumber(Number.NaN)).toBe(NO_VALUE);
  });

  it("writes a date day first", () => {
    expect(formatDate("2025-12-01T07:40:00Z")).toBe("1 Dec");
    expect(formatDate("2025-11-15T08:40:00Z")).toBe("15 Nov");
    expect(formatDate("nonsense")).toBe(NO_VALUE);
  });

  it("writes an age in full words", () => {
    expect(formatAge(12 * MINUTE + 20 * SECOND)).toBe("12 minutes");
    expect(formatAge(MINUTE)).toBe("1 minute");
    expect(formatAge(40 * SECOND)).toBe("40 seconds");
    expect(formatAge(3 * HOUR)).toBe("3 hours");
  });

  it("names a day by its weekday within the week, otherwise by its date", () => {
    expect(formatDayName("2025-11-27T15:14:00Z", NOW)).toBe("Thursday");
    expect(formatDayName("2025-11-27T15:14:00Z", NOW, "short")).toBe("Thu");
    expect(formatDayName("2025-12-03T09:00:00Z", NOW)).toBe("3 Dec");
  });
});

describe("formatMonthYear", () => {
  it("writes the short month and the year", () => {
    expect(formatMonthYear("2027-03-01T00:00:00.000Z")).toBe("Mar 2027");
  });
  it("shows the dash for a moment it cannot read", () => {
    expect(formatMonthYear("not a date")).toBe("—");
  });
});

describe("formats added for the Activity page (05.1)", () => {
  it("writes an activity amount by what the money did", () => {
    expect(formatActivityAmount(8.97, "hour", "saves")).toBe("−$8.97/hr");
    expect(formatActivityAmount(0.4, "day", "costs")).toBe("$0.40/day");
    expect(formatActivityAmount(17.94, null, "wasted")).toBe("$17.94 wasted");
    expect(formatActivityAmount(Number.NaN, null, "saves")).toBe("—");
  });

  it("rounds money to whole dollars for a small label", () => {
    expect(formatRoundedMoney(460.37)).toBe("$460");
    expect(formatRoundedMoney(1240)).toBe("$1,240");
    expect(formatRoundedMoney(-0.2)).toBe("$0");
    expect(formatRoundedMoney(Number.POSITIVE_INFINITY)).toBe("—");
  });
});

describe("formatIsoDate", () => {
  it("writes the UTC calendar date, year first", () => {
    expect(formatIsoDate("2025-11-24T07:40:00.000Z")).toBe("2025-11-24");
    expect(formatIsoDate(Date.UTC(2025, 10, 30, 23, 59))).toBe("2025-11-30");
    expect(formatIsoDate("not a date")).toBe(NO_VALUE);
  });
});
