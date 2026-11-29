/**
 * Everything the dashboard shows, once every read has arrived. Each piece
 * is exactly what one API function returned, already validated.
 */
import type {
  Action,
  ActivityEvent,
  ActivitySummary,
  Budget,
  GuardianSettings,
  GuardianStatus,
  Insight,
  InsightDetail,
  Instance,
  ResourceReadings,
} from "@/api";

export type DashboardData = {
  instances: Instance[];
  budget: Budget;
  /** Every finding: open, watching and done. */
  insights: Insight[];
  summary: ActivitySummary;
  settings: GuardianSettings;
  /** Live, stale or paused, and when Guardian was switched on (first use). */
  status: GuardianStatus;
  /** Settings changes from the activity log, newest first: who set the budget. */
  settingChanges: ActivityEvent[];
  /** The pinned idle finding with its proposed action, or null when nothing is idle. */
  topIdle: InsightDetail | null;
  /** The open budget finding's proposed pause rule, or null: names the pause target. */
  budgetAction: Action | null;
  /** The 48-hour readings of each running resource, by resource id. */
  readings: ReadonlyMap<string, ResourceReadings>;
  /** The project the page shows: "llm-research". */
  project: string;
  /** The moment the figures are worked out for, on the data layer's clock. */
  now: number;
};
