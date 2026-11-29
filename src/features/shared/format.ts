/**
 * The one formatting module (decision 43). Components take finished text;
 * every amount, share, time and duration a screen shows is formatted here,
 * so the same figure always reads the same way.
 *
 * Rules:
 * - Locale en-US, time zone UTC (the screens show UTC). The year is never shown.
 * - Pure functions. "Now" is always an argument, never `Date.now()`.
 * - A number that is not finite (NaN, Infinity) has no honest reading, so
 *   it becomes an em dash, "—", never "NaN" or "$∞".
 * - Honest words are built in: savings say "up to", forecasts say "around".
 */

/** What a value with no honest reading shows. */
export const NO_VALUE = "—";

/** A moment: milliseconds since 1970, or an ISO date-time from the API. */
export type Moment = number | string;

const toTime = (moment: Moment): number =>
  typeof moment === "number" ? moment : Date.parse(moment);

const usdCents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usdWhole = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** From this amount up, money is shown in whole dollars (the Metric note: cents below $100,000). */
const WHOLE_DOLLARS_FROM = 100_000;

/**
 * Money: "$8,240.00", "$214.20"; whole dollars at or above $100,000
 * ("$1,215,000"). Negative amounts keep their sign ("-$12.00"); anything
 * that rounds to zero is "$0.00", never "-$0.00".
 */
export function formatMoney(amount: number): string {
  if (!Number.isFinite(amount)) return NO_VALUE;
  const cents = Math.round(amount * 100);
  if (cents === 0) return usdCents.format(0);
  return Math.abs(cents) >= WHOLE_DOLLARS_FROM * 100
    ? usdWhole.format(cents / 100)
    : usdCents.format(cents / 100);
}

/** The unit of a money rate. */
export type RateUnit = "hr" | "day";

/** How a rate is written. `spaced` is the findings table's form: "$41.80 / day". */
export type RateOptions = { spaced?: boolean };

/** A money rate: "$8.97/hr", "$214.88/day", or "$41.80 / day" when spaced. */
export function formatRate(amount: number, unit: RateUnit, options: RateOptions = {}): string {
  const money = formatMoney(amount);
  if (money === NO_VALUE) return NO_VALUE;
  return options.spaced ? `${money} / ${unit}` : `${money}/${unit}`;
}

/**
 * A saving, always as a ceiling: "up to $214.88/day". A saving is never
 * shown without "up to" (agent-behavior.md, section 6).
 */
export function formatUpTo(
  amount: number,
  unit: RateUnit = "day",
  options: RateOptions = {},
): string {
  const rate = formatRate(amount, unit, options);
  return rate === NO_VALUE ? NO_VALUE : `up to ${rate}`;
}

/** Starts a phrase with a capital, for the start of a sentence or a cell. */
export type PhraseOptions = { capitalize?: boolean };

const phrase = (text: string, options: PhraseOptions) =>
  options.capitalize ? text.charAt(0).toUpperCase() + text.slice(1) : text;

/**
 * A forecast amount, always approximate and in whole dollars: "around
 * $558", or "Around $749" with `capitalize`.
 */
export function formatAroundMoney(amount: number, options: PhraseOptions = {}): string {
  if (!Number.isFinite(amount)) return NO_VALUE;
  const dollars = Math.round(amount);
  return phrase(`around ${usdWhole.format(dollars === 0 ? 0 : dollars)}`, options);
}

/** A share given from 0 to 100: "82%". Whole numbers unless `decimals` is set. */
export function formatPercent(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return NO_VALUE;
  const factor = 10 ** decimals;
  const rounded = Math.round(value * factor) / factor;
  return `${(rounded === 0 ? 0 : rounded).toFixed(decimals)}%`;
}

/** A multiple with one decimal: "2.2×", "0.9×". */
export function formatMultiplier(value: number): string {
  if (!Number.isFinite(value)) return NO_VALUE;
  const rounded = Math.round(value * 10) / 10;
  return `${(rounded === 0 ? 0 : rounded).toFixed(1)}×`;
}

const clock = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "UTC",
});
const weekdayShort = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" });
const weekdayLong = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" });
const monthShort = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

/** True when a moment can be read. */
const readable = (time: number) => Number.isFinite(time);

/** A clock time, 24-hour, UTC: "08:10". */
export function formatClock(moment: Moment): string {
  const time = toTime(moment);
  return readable(time) ? clock.format(time) : NO_VALUE;
}

/**
 * A calendar date for machines and spreadsheets, UTC: "2025-11-24". Used
 * where the text is read by software (the Activity CSV), not by people.
 */
export function formatIsoDate(moment: Moment): string {
  const time = toTime(moment);
  return readable(time) ? new Date(time).toISOString().slice(0, 10) : NO_VALUE;
}

/** A day: "Mon 24 Nov". */
export function formatDay(moment: Moment): string {
  const time = toTime(moment);
  if (!readable(time)) return NO_VALUE;
  const date = new Date(time);
  return `${weekdayShort.format(date)} ${date.getUTCDate()} ${monthShort.format(date)}`;
}

/** A day and time within the week: "Sun 08:10". */
export function formatDayTime(moment: Moment): string {
  const time = toTime(moment);
  return readable(time) ? `${weekdayShort.format(time)} ${clock.format(time)}` : NO_VALUE;
}

/** The part of the day an hour falls in, for forecast phrases. */
function partOfDay(hour: number): "morning" | "afternoon" | "evening" | "night" {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

const DAY = 86_400_000;
const startOfDay = (time: number) => Math.floor(time / DAY) * DAY;

/**
 * A forecast moment in loose words, because a straight-line forecast is not
 * precise: "Wednesday afternoon", "this evening", "tonight", "tomorrow
 * morning". More than 6 days away it is the day: "Mon 1 Dec".
 */
export function formatForecastPhrase(moment: Moment, now: Moment): string {
  const time = toTime(moment);
  const current = toTime(now);
  if (!readable(time) || !readable(current)) return NO_VALUE;
  const part = partOfDay(new Date(time).getUTCHours());
  const days = Math.round((startOfDay(time) - startOfDay(current)) / DAY);
  if (days === 0) return part === "night" ? "tonight" : `this ${part}`;
  if (days === 1) return `tomorrow ${part}`;
  if (days > 1 && days <= 6) return `${weekdayLong.format(time)} ${part}`;
  return formatDay(time);
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

/**
 * A length of time: "40 s", "1 min 52 s", "2 min", "24 h". From one hour
 * up it is whole hours, as the idle labels show ("idle 24 h").
 */
export function formatDuration(milliseconds: number): string {
  if (!Number.isFinite(milliseconds)) return NO_VALUE;
  const value = Math.max(0, milliseconds);
  if (value >= HOUR) return `${Math.round(value / HOUR)} h`;
  const seconds = Math.round(value / SECOND);
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest ? `${minutes} min ${rest} s` : `${minutes} min`;
}

/** How an estimate is written: "short" for a step ("about 2 min"), "long" for a heading ("about 3 minutes"). */
export type EstimateStyle = "short" | "long";

/** An estimated duration, never exact: "a few seconds", "about 2 min", "about 3 minutes". */
export function formatEstimate(seconds: number, style: EstimateStyle = "short"): string {
  if (!Number.isFinite(seconds)) return NO_VALUE;
  if (seconds < 10) return "a few seconds";
  if (seconds < 60) {
    const rounded = Math.round(seconds / 10) * 10;
    return style === "short" ? `about ${rounded} s` : `about ${rounded} seconds`;
  }
  const minutes = Math.round(seconds / 60);
  if (style === "short") return `about ${minutes} min`;
  return `about ${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
}

/**
 * The time left in an undo window: "9:58". A started second counts as a
 * whole one, so "0:00" appears only when the window has closed.
 */
export function formatCountdown(milliseconds: number): string {
  if (!Number.isFinite(milliseconds)) return NO_VALUE;
  const seconds = Math.ceil(Math.max(0, milliseconds) / SECOND);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** How a relative time is written: "long" ("12 minutes ago") or "short" ("12 min ago"). */
export type RelativeStyle = "long" | "short";

const units = {
  second: { long: ["second", "seconds"], short: ["s", "s"] },
  minute: { long: ["minute", "minutes"], short: ["min", "min"] },
  hour: { long: ["hour", "hours"], short: ["h", "h"] },
  day: { long: ["day", "days"], short: ["d", "d"] },
} as const;

/**
 * How long ago something happened, from `now`: "12 minutes ago", "40
 * seconds ago", or in the short style "12 min ago", "24 h ago". A future
 * moment reads "in 5 min". Under a second is "just now".
 */
export function formatRelative(moment: Moment, now: Moment, style: RelativeStyle = "long"): string {
  const time = toTime(moment);
  const current = toTime(now);
  if (!readable(time) || !readable(current)) return NO_VALUE;
  const difference = current - time;
  const size = Math.abs(difference);
  if (size < SECOND) return "just now";

  let count: number;
  let unit: keyof typeof units;
  if (size < MINUTE) [count, unit] = [Math.floor(size / SECOND), "second"];
  else if (size < HOUR) [count, unit] = [Math.floor(size / MINUTE), "minute"];
  else if (size < 2 * DAY) [count, unit] = [Math.round(size / HOUR), "hour"];
  else [count, unit] = [Math.floor(size / DAY), "day"];

  const word = units[unit][style][count === 1 ? 0 : 1];
  const amount = `${count} ${word}`;
  return difference >= 0 ? `${amount} ago` : `in ${amount}`;
}

/** A data rate: "0.1 MB/s" below 10, "38 MB/s" from 10. */
export function formatMegabytesPerSecond(value: number): string {
  if (!Number.isFinite(value)) return NO_VALUE;
  const rate = Math.max(0, value);
  return rate < 10 ? `${Math.round(rate * 10) / 10} MB/s` : `${Math.round(rate)} MB/s`;
}

/** A size: "1.2 GB" below 10, "80 GB" from 10. */
export function formatGigabytes(value: number): string {
  if (!Number.isFinite(value)) return NO_VALUE;
  const size = Math.max(0, value);
  return size < 10 ? `${Math.round(size * 10) / 10} GB` : `${Math.round(size)} GB`;
}

/**
 * A budget limit or another whole-dollar amount: "$10,000". Cents are kept
 * when there are any ("$9,512.50"), so nothing is rounded away.
 */
export function formatWholeMoney(amount: number): string {
  if (!Number.isFinite(amount)) return NO_VALUE;
  const cents = Math.round(amount * 100);
  return cents % 100 === 0 ? usdWhole.format(cents / 100) : formatMoney(amount);
}

const monthLong = new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" });

/** A weekday in full: "Sunday". */
export function formatWeekday(moment: Moment): string {
  const time = toTime(moment);
  return readable(time) ? weekdayLong.format(time) : NO_VALUE;
}

/** A month in full: "November". */
export function formatMonth(moment: Moment): string {
  const time = toTime(moment);
  return readable(time) ? monthLong.format(time) : NO_VALUE;
}

/** A month and day, as a reset date is written: "Dec 1". */
export function formatMonthDay(moment: Moment): string {
  const time = toTime(moment);
  if (!readable(time)) return NO_VALUE;
  return `${monthShort.format(time)} ${new Date(time).getUTCDate()}`;
}

const monthYear = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/**
 * A month with its year: "Mar 2027". The one place a year is shown: an end
 * date more than a year away (a reservation, screen 02.13), where the month
 * alone would be ambiguous.
 */
export function formatMonthYear(moment: Moment): string {
  const time = toTime(moment);
  return readable(time) ? monthYear.format(time) : NO_VALUE;
}

/**
 * A forecast moment in the fewest words, for a small note: "Wed PM",
 * "Thu AM". Half a day is as precise as a straight-line forecast deserves;
 * the long form is `formatForecastPhrase`.
 */
export function formatDayHalf(moment: Moment): string {
  const time = toTime(moment);
  if (!readable(time)) return NO_VALUE;
  const half = new Date(time).getUTCHours() < 12 ? "AM" : "PM";
  return `${weekdayShort.format(time)} ${half}`;
}

const countWords = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

/** A small count in words, as running text writes it: "four"; 10 and up in figures: "12". */
export function formatCountWord(count: number): string {
  if (!Number.isFinite(count)) return NO_VALUE;
  const whole = Math.max(0, Math.round(count));
  return countWords[whole] ?? String(whole);
}

/** A count with its noun, singular or plural: "1 action", "12 GPUs", "4 clusters". */
export function formatCount(count: number, singular: string, plural = `${singular}s`): string {
  if (!Number.isFinite(count)) return NO_VALUE;
  return `${count} ${count === 1 ? singular : plural}`;
}

/** The GPU model as the rows write it, without the memory size: "A100-80GB" → "A100". */
export function formatGpuModel(gpuType: string): string {
  return gpuType.split("-")[0] || gpuType;
}

/** A person's first name from their work address: "sam@acme.ai" → "Sam". */
export function formatFirstName(email: string): string {
  const local = email.split("@")[0]?.split(/[._-]/)[0] ?? "";
  return local ? local.charAt(0).toUpperCase() + local.slice(1) : email;
}

const wholeNumber = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** A count with thousands separators: "1,217". */
export function formatNumber(count: number): string {
  return Number.isFinite(count) ? wholeNumber.format(count) : NO_VALUE;
}

/** A date within the year, day first: "15 Nov", "1 Dec" (01.9: "Until 1 Dec"). */
export function formatDate(moment: Moment): string {
  const time = toTime(moment);
  if (!readable(time)) return NO_VALUE;
  return `${new Date(time).getUTCDate()} ${monthShort.format(time)}`;
}

/**
 * How old something is, in full words for a sentence: "12 minutes",
 * "1 minute", "3 hours". Under a minute it is seconds.
 */
export function formatAge(milliseconds: number): string {
  if (!Number.isFinite(milliseconds)) return NO_VALUE;
  const age = Math.max(0, milliseconds);
  if (age < MINUTE) return formatCount(Math.floor(age / SECOND), "second");
  if (age < HOUR) return formatCount(Math.floor(age / MINUTE), "minute");
  return formatCount(Math.round(age / HOUR), "hour");
}

/** How a day is named: "long" ("Thursday") or "short" ("Thu"). */
export type DayNameStyle = "long" | "short";

/**
 * The day a moment falls on, as a sentence names it: the weekday within the
 * next 6 days ("Thursday", or "Thu" in the short style), otherwise the date
 * ("3 Dec"), because a weekday further away is ambiguous.
 */
export function formatDayName(moment: Moment, now: Moment, style: DayNameStyle = "long"): string {
  const time = toTime(moment);
  const current = toTime(now);
  if (!readable(time) || !readable(current)) return NO_VALUE;
  const days = Math.round((startOfDay(time) - startOfDay(current)) / DAY);
  if (days < 0 || days > 6) return formatDate(time);
  return (style === "long" ? weekdayLong : weekdayShort).format(time);
}

/**
 * Money rounded to whole dollars, for a small label where cents would
 * crowd: "$460", "$1,240". Not for a total someone reconciles; use
 * `formatMoney` there.
 */
export function formatRoundedMoney(amount: number): string {
  if (!Number.isFinite(amount)) return NO_VALUE;
  const dollars = Math.round(amount);
  return usdWhole.format(dollars === 0 ? 0 : dollars);
}

/** What an activity row's money did (contract section 6). */
export type ActivityAmountEffect = "saves" | "costs" | "wasted";

/**
 * The money column of an activity row (screen 05.1): billing that stopped
 * is a saving with a minus sign ("−$8.97/hr"), a new cost is plain
 * ("$0.40/day"), and waste says so ("$17.94 wasted"). The minus is the
 * true minus sign (U+2212), which lines up with the figures.
 */
export function formatActivityAmount(
  amount: number,
  per: "hour" | "day" | null,
  effect: ActivityAmountEffect,
): string {
  const unit = per === "hour" ? "hr" : per === "day" ? "day" : null;
  const money = unit ? formatRate(amount, unit) : formatMoney(amount);
  if (money === NO_VALUE) return NO_VALUE;
  if (effect === "saves") return `−${money}`;
  if (effect === "wasted") return `${money} wasted`;
  return money;
}
