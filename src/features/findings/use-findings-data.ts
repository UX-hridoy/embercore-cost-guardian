"use client";

import { useQueryClient, type UseQueryResult } from "@tanstack/react-query";

import type { FindingsData } from "../dashboard/model/finding-rows";
import { queryKeys } from "../shared/queries/query-keys";
import { useActivity } from "../shared/queries/use-activity";
import { useBudget } from "../shared/queries/use-budget";
import { useGuardianStatus } from "../shared/queries/use-guardian-status";
import { useInsights } from "../shared/queries/use-insights";
import { useInstances } from "../shared/queries/use-instances";
import { useNow } from "../shared/use-now";
import { CURRENT_PROJECT, budgetScope } from "../shell/current-user";

const MINUTE = 60_000;

/** The same filter as the dashboard's, so both pages share one cached read. */
const SETTING_CHANGES = { kinds: ["setting-changed" as const], limit: 50 };

export type FindingsState =
  | { status: "pending" }
  | { status: "error"; retry: () => void; retrying: boolean }
  | { status: "success"; data: FindingsData };

/**
 * Every read the findings page needs, as one state: the findings, the
 * machines and budget their words come from, who changed the budget, and
 * Guardian's status (stale data blocks Review). These are the dashboard's
 * reads, so moving between the two pages reads nothing twice.
 */
export function useFindingsData(): FindingsState {
  const queryClient = useQueryClient();
  const now = Math.floor(useNow() / MINUTE) * MINUTE;
  const insights = useInsights();
  const instances = useInstances();
  const budget = useBudget(budgetScope(CURRENT_PROJECT));
  const settingChanges = useActivity(SETTING_CHANGES);
  const status = useGuardianStatus();

  const all: UseQueryResult[] = [insights, instances, budget, settingChanges, status];
  if (all.some((query) => query.isError)) {
    return {
      status: "error",
      retrying: all.some((query) => query.isFetching),
      retry: () => void queryClient.refetchQueries({ queryKey: queryKeys.all }),
    };
  }
  if (!insights.data || !instances.data || !budget.data || !settingChanges.data || !status.data) {
    return { status: "pending" };
  }
  return {
    status: "success",
    data: {
      insights: insights.data,
      instances: instances.data,
      budget: budget.data,
      settingChanges: settingChanges.data,
      status: status.data,
      project: CURRENT_PROJECT,
      now,
    },
  };
}
