"use client";

import { useQuery } from "@tanstack/react-query";

import { useDataLayer } from "../data-layer";
import { REFRESH_MS } from "./query-client";
import { queryKeys } from "./query-keys";

/** Every instance in the project, running and stopped. Refetched every 60 s. */
export function useInstances() {
  const { api } = useDataLayer();
  return useQuery({
    queryKey: queryKeys.instances(),
    queryFn: () => api.getInstances(),
    refetchInterval: REFRESH_MS,
  });
}
