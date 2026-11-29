"use client";

import { useQuery } from "@tanstack/react-query";

import { useDataLayer } from "../data-layer";
import { REFRESH_MS } from "./query-client";
import { queryKeys } from "./query-keys";

/** The budget for a scope ("project:llm-research"). Refetched every 60 s. */
export function useBudget(scope: string) {
  const { api } = useDataLayer();
  return useQuery({
    queryKey: queryKeys.budget(scope),
    queryFn: () => api.getBudget(scope),
    refetchInterval: REFRESH_MS,
  });
}
