"use client";

import { useQuery } from "@tanstack/react-query";

import type { InsightFilter } from "@/api";

import { useDataLayer } from "../data-layer";
import { REFRESH_MS } from "./query-client";
import { queryKeys } from "./query-keys";

/** Findings, filtered by status and type (all of them by default). Refetched every 60 s. */
export function useInsights(filter: InsightFilter = {}) {
  const { api } = useDataLayer();
  return useQuery({
    queryKey: queryKeys.insights.list(filter),
    queryFn: () => api.getInsights(filter),
    refetchInterval: REFRESH_MS,
  });
}
