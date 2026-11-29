/**
 * Page-wide states of the dashboard: first use (01.2), stale data (01.5)
 * and paused (01.6). Each is read from Guardian's status, never guessed.
 */
import { formatAge, formatClock, formatFirstName } from "../../shared/format";
import type { DashboardData } from "./dashboard-data";

/** True while Guardian is gathering its first `idleForHours` of measurements (01.2). */
export function isLearning(data: DashboardData): boolean {
  return data.status.state === "live" && data.now < Date.parse(data.status.firstCheckAt);
}

/** True when the data is older than "Ignore data older than": nothing may be approved (A12). */
export function isStale(data: DashboardData): boolean {
  return data.status.state === "stale";
}

/** The slim line across the top of the page, or null when there is nothing page-wide to say. */
export type PageBannerView =
  | { kind: "stale"; message: string; actionLabel: "Refresh" }
  | { kind: "paused"; message: string; actionLabel: "Resume" };

export function pageBanner(data: DashboardData): PageBannerView | null {
  const { status, settings } = data;
  if (status.state === "paused") {
    const who = settings.pausedBy ? ` by ${formatFirstName(settings.pausedBy)}` : "";
    const when = settings.pausedAt ? ` at ${formatClock(settings.pausedAt)}` : "";
    return {
      kind: "paused",
      message: `Paused${who}${when}. No new findings until you resume.`,
      actionLabel: "Resume",
    };
  }
  if (status.state === "stale") {
    const age = formatAge(data.now - Date.parse(status.dataUpdatedAt));
    return {
      kind: "stale",
      message: `Data is ${age} old. Guardian won’t act until it is fresh.`,
      actionLabel: "Refresh",
    };
  }
  return null;
}
