/**
 * Small helpers for the plain-English text the mock backend writes into
 * its data (log messages, refusals, step labels), as a real backend would.
 * Screens format their own figures in `src/features/shared/format.ts`.
 */

const SECOND = 1000;

/** "sam@acme.ai" → "Sam". */
export function firstName(email: string): string {
  const local = email.split("@")[0] ?? email;
  return local.charAt(0).toUpperCase() + local.slice(1);
}

/** A span of time in words: "40 seconds", "4 minutes". */
export function ago(milliseconds: number): string {
  const seconds = Math.max(1, Math.round(milliseconds / SECOND));
  if (seconds < 60) return `${seconds} ${seconds === 1 ? "second" : "seconds"}`;
  const minutes = Math.round(seconds / 60);
  return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
}

const wholeDollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** Whole dollars, for a threshold in a sentence: "$9,500". */
export function dollars(amount: number): string {
  return wholeDollars.format(amount);
}

/** "1 instance", "3 instances". */
export function count(amount: number, noun: string): string {
  return `${amount} ${noun}${amount === 1 ? "" : "s"}`;
}

/** A time of day on the 24-hour clock, in UTC as the screens show it: "08:24". */
export function clockTime(time: number): string {
  return new Date(time).toISOString().slice(11, 16);
}

/** A length of time, short: "1 min 54 s", "2 h", "2 h 30 min". */
export function duration(milliseconds: number): string {
  const seconds = Math.max(0, Math.round(milliseconds / SECOND));
  if (seconds < 60) return `${seconds} s`;
  if (seconds < 3600) {
    const rest = seconds % 60;
    return `${Math.floor(seconds / 60)} min${rest ? ` ${rest} s` : ""}`;
  }
  const minutes = Math.round(seconds / 60);
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ""}`;
}
