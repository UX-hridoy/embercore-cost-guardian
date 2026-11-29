"use client";

import { useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { useMemo } from "react";

import { queryKeys } from "../shared/queries/query-keys";
import { useActivity } from "../shared/queries/use-activity";
import { useActivitySummary } from "../shared/queries/use-activity-summary";
import { useBudget } from "../shared/queries/use-budget";
import { useGuardianSettings } from "../shared/queries/use-guardian-settings";
import { useGuardianStatus } from "../shared/queries/use-guardian-status";
import { useInsight } from "../shared/queries/use-insight";
import { useInsights } from "../shared/queries/use-insights";
import { useInstances } from "../shared/queries/use-instances";
import { useResourcesReadings } from "../shared/queries/use-resource-readings";
import { useNow } from "../shared/use-now";
import { budgetScope, CURRENT_PROJECT } from "../shell/current-user";
import type { DashboardData } from "./model/dashboard-data";
import { openBudgetProposal, runningResources, topIdleFinding } from "./model/fleet";

const MINUTE = 60_000;

/** Settings changes are few; 50 reaches far back enough to find who set the budget. */
const SETTING_CHANGES = { kinds: ["setting-changed" as const], limit: 50 };

export type DashboardState =
  | { status: "pending" }
  | { status: "error"; retry: () => void; retrying: boolean }
  | { status: "success"; data: DashboardData };

/** A query that is still on its way. A query that waits for an id (disabled) is not. */
const isLoading = (query: UseQueryResult) => query.isLoading;

/**
 * Every read the dashboard needs, as one state: pending until all have
 * arrived, error as soon as one fails (then no figure is shown, Figma
 * 01.7), success with all of them.
 */
export function useDashboardData(): DashboardState {
  const queryClient = useQueryClient();
  // The figures move by the minute; a countdown elsewhere reads `useNow` itself.
  const now = Math.floor(useNow() / MINUTE) * MINUTE;
  const instances = useInstances();
  const budget = useBudget(budgetScope(CURRENT_PROJECT));
  const insights = useInsights();
  const summary = useActivitySummary();
  const settings = useGuardianSettings();
  const status = useGuardianStatus();
  const settingChanges = useActivity(SETTING_CHANGES);

  const top = insights.data ? topIdleFinding(insights.data) : null;
  const topIdle = useInsight(top?.id ?? null);
  const budgetFinding = insights.data ? openBudgetProposal(insights.data) : null;
  const budgetDetail = useInsight(budgetFinding?.id ?? null);
  const resourceIds = useMemo(
    () => (instances.data ? runningResources(instances.data).map((r) => r.id) : []),
    [instances.data],
  );
  const readings = useResourcesReadings(resourceIds);

  const all: UseQueryResult[] = [
    instances,
    budget,
    insights,
    summary,
    settings,
    status,
    settingChanges,
    topIdle,
    budgetDetail,
    ...readings,
  ];

  if (all.some((query) => query.isError)) {
    return {
      status: "error",
      retrying: all.some((query) => query.isFetching),
      retry: () => void queryClient.refetchQueries({ queryKey: queryKeys.all }),
    };
  }
  if (
    all.some(isLoading) ||
    !instances.data ||
    !budget.data ||
    !insights.data ||
    !summary.data ||
    !settings.data ||
    !status.data ||
    !settingChanges.data
  ) {
    return { status: "pending" };
  }

  return {
    status: "success",
    data: {
      instances: instances.data,
      budget: budget.data,
      insights: insights.data,
      summary: summary.data,
      settings: settings.data,
      status: status.data,
      settingChanges: settingChanges.data,
      topIdle: topIdle.data ?? null,
      budgetAction: budgetDetail.data?.action ?? null,
      readings: new Map(
        resourceIds.flatMap((id, index) => {
          const data = readings[index]?.data;
          return data ? [[id, data] as const] : [];
        }),
      ),
      project: CURRENT_PROJECT,
      now,
    },
  };
}
