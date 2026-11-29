/**
 * Every query key in one place. A key names a piece of cached data, so
 * after a change the screens can refresh exactly what it touched:
 *
 *   queryClient.invalidateQueries({ queryKey: queryKeys.insights.all });
 *
 * Keys are nested from general to specific, so invalidating a prefix
 * refreshes everything under it.
 */
import type { ActivityFilter, InsightFilter, ReadingsWindow } from "@/api";

const root = ["guardian"] as const;

export const queryKeys = {
  /** Everything the app has cached. */
  all: root,
  status: () => [...root, "status"] as const,
  settings: () => [...root, "settings"] as const,
  instances: () => [...root, "instances"] as const,
  budget: (scope: string) => [...root, "budget", scope] as const,
  insights: {
    all: [...root, "insights"] as const,
    list: (filter: InsightFilter = {}) => [...root, "insights", "list", filter] as const,
    detail: (id: string) => [...root, "insights", "detail", id] as const,
  },
  actions: {
    all: [...root, "actions"] as const,
    detail: (id: string) => [...root, "actions", id] as const,
  },
  metrics: (instanceId: string, window: ReadingsWindow) =>
    [...root, "metrics", instanceId, window] as const,
  readings: (resourceId: string, window: ReadingsWindow) =>
    [...root, "readings", resourceId, window] as const,
  activity: {
    all: [...root, "activity"] as const,
    list: (filter: ActivityFilter = {}) => [...root, "activity", "list", filter] as const,
    /** The Activity page's log, one page of 20 at a time ("Load older"). */
    log: (filter: ActivityFilter = {}) => [...root, "activity", "log", filter] as const,
    summary: () => [...root, "activity", "summary"] as const,
  },
};
