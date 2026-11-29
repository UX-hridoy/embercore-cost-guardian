"use client";

import { useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { useMemo } from "react";

import type { Budget, GuardianSettings, Insight, Instance, ResourceReadings } from "@/api";

import { runningResources } from "../dashboard/model/fleet";
import { queryKeys } from "../shared/queries/query-keys";
import { useBudget } from "../shared/queries/use-budget";
import { useGuardianSettings } from "../shared/queries/use-guardian-settings";
import { useInsights } from "../shared/queries/use-insights";
import { useInstances } from "../shared/queries/use-instances";
import { useResourcesReadings } from "../shared/queries/use-resource-readings";
import { useNow } from "../shared/use-now";
import { budgetScope, CURRENT_PROJECT } from "../shell/current-user";

const MINUTE = 60_000;

/** Everything the Guardrails page shows, once every read has arrived. */
export type GuardrailsData = {
  budget: Budget;
  settings: GuardianSettings;
  instances: Instance[];
  /** For "Protect a resource": which running resources are idle. */
  insights: Insight[];
  /** For "Protect a resource": whether a working resource is busy or steady. */
  readings: ReadonlyMap<string, ResourceReadings>;
  project: string;
  now: number;
};

export type GuardrailsState =
  | { status: "pending" }
  | { status: "error"; retry: () => void; retrying: boolean }
  | { status: "success"; data: GuardrailsData };

/**
 * The Guardrails page's reads as one state, like the dashboard's: pending
 * until all have arrived, error as soon as one fails (no saved value is
 * shown that could be out of date), success with all of them. They share
 * the cache with the dashboard, so a save shows on both at once.
 */
export function useGuardrailsData(): GuardrailsState {
  const queryClient = useQueryClient();
  const now = Math.floor(useNow() / MINUTE) * MINUTE;
  const budget = useBudget(budgetScope(CURRENT_PROJECT));
  const settings = useGuardianSettings();
  const instances = useInstances();
  const insights = useInsights();
  const resourceIds = useMemo(
    () => (instances.data ? runningResources(instances.data).map((resource) => resource.id) : []),
    [instances.data],
  );
  const readings = useResourcesReadings(resourceIds);
  const all: UseQueryResult[] = [budget, settings, instances, insights, ...readings];

  if (all.some((query) => query.isError)) {
    return {
      status: "error",
      retrying: all.some((query) => query.isFetching),
      retry: () => void queryClient.refetchQueries({ queryKey: queryKeys.all }),
    };
  }
  if (all.some((query) => query.isLoading) || !budget.data || !settings.data) {
    return { status: "pending" };
  }
  if (!instances.data || !insights.data) return { status: "pending" };

  return {
    status: "success",
    data: {
      budget: budget.data,
      settings: settings.data,
      instances: instances.data,
      insights: insights.data,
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
