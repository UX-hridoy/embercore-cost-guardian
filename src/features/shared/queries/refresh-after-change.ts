/**
 * What to read again after something changed a finding or an action: the
 * findings, the machines (stopped or running again), the budget's spend
 * and savings, the activity log and the header's status. The dashboard and
 * the findings page then update without a reload.
 */
import type { QueryClient } from "@tanstack/react-query";

import { queryKeys } from "./query-keys";

export function refreshAfterChange(queryClient: QueryClient): Promise<unknown> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.insights.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.actions.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.instances() }),
    queryClient.invalidateQueries({ queryKey: [...queryKeys.all, "metrics"] }),
    queryClient.invalidateQueries({ queryKey: [...queryKeys.all, "budget"] }),
    queryClient.invalidateQueries({ queryKey: queryKeys.activity.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.status() }),
    queryClient.invalidateQueries({ queryKey: queryKeys.settings() }),
  ]);
}
