"use client";

import { useQuery } from "@tanstack/react-query";

import type { ReadingsWindow } from "@/api";

import { useDataLayer } from "../data-layer";
import { REFRESH_MS } from "./query-client";
import { queryKeys } from "./query-keys";

/** The latest hour in 5-minute readings: the newest one is the machine as it is now. */
export const LATEST_WINDOW: ReadingsWindow = { hours: 1, points: 12 };

/**
 * One machine's readings (contract section 2). With the default window it
 * is the newest reading: GPU use now, and the last activity with who it came
 * from. Pass `null` to wait until the machine is known.
 */
export function useInstanceMetrics(
  instanceId: string | null,
  window: ReadingsWindow = LATEST_WINDOW,
) {
  const { api } = useDataLayer();
  return useQuery({
    queryKey: queryKeys.metrics(instanceId ?? "", window),
    queryFn: () => api.getInstanceMetrics(instanceId ?? "", window),
    enabled: instanceId !== null,
    refetchInterval: REFRESH_MS,
  });
}
