"use client";

import { useQuery } from "@tanstack/react-query";

import { useDataLayer } from "../data-layer";
import { REFRESH_MS } from "./query-client";
import { queryKeys } from "./query-keys";

/** This period's savings and what Guardian did: saved, actions taken, undone. Refetched every 60 s. */
export function useActivitySummary() {
  const { api } = useDataLayer();
  return useQuery({
    queryKey: queryKeys.activity.summary(),
    queryFn: () => api.getActivitySummary(),
    refetchInterval: REFRESH_MS,
  });
}
