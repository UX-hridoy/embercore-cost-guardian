"use client";

import { useQueries, useQuery } from "@tanstack/react-query";

import type { ReadingsWindow } from "@/api";

import { useDataLayer } from "../data-layer";
import { REFRESH_MS } from "./query-client";
import { queryKeys } from "./query-keys";

/** The 48-hour window of the Idle Timeline: 72 readings, one per 40 minutes. */
export const TIMELINE_WINDOW: ReadingsWindow = { hours: 48 };

/**
 * The combined readings of a cluster or a single machine (contract 2a).
 * Pass `null` to wait until the resource is known.
 */
export function useResourceReadings(
  resourceId: string | null,
  window: ReadingsWindow = TIMELINE_WINDOW,
) {
  const { api } = useDataLayer();
  return useQuery({
    queryKey: queryKeys.readings(resourceId ?? "", window),
    queryFn: () => api.getResourceReadings(resourceId ?? "", window),
    enabled: resourceId !== null,
    refetchInterval: REFRESH_MS,
  });
}

/** The readings of several resources at once, one query each (shared cache with the single hook). */
export function useResourcesReadings(
  resourceIds: readonly string[],
  window: ReadingsWindow = TIMELINE_WINDOW,
) {
  const { api } = useDataLayer();
  return useQueries({
    queries: resourceIds.map((resourceId) => ({
      queryKey: queryKeys.readings(resourceId, window),
      queryFn: () => api.getResourceReadings(resourceId, window),
      refetchInterval: REFRESH_MS,
    })),
  });
}
