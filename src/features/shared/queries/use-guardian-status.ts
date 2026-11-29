"use client";

import { useQuery } from "@tanstack/react-query";

import { useDataLayer } from "../data-layer";
import { REFRESH_MS } from "./query-client";
import { queryKeys } from "./query-keys";

/** The header's Agent Status: live, stale or paused, and when data last arrived. Polled every 60 s. */
export function useGuardianStatus() {
  const { api } = useDataLayer();
  return useQuery({
    queryKey: queryKeys.status(),
    queryFn: () => api.getGuardianStatus(),
    refetchInterval: REFRESH_MS,
  });
}
