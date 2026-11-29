"use client";

import { hasBudgetLimit, isApiError } from "@/api";

import { useDashboardData } from "../../dashboard/use-dashboard-data";
import { useAction } from "../../shared/queries/use-action";
import { useInsight } from "../../shared/queries/use-insight";
import { useActionWatch } from "../action-watch";
import type { BudgetReviewInput } from "./budget-input";

export type BudgetReviewState =
  | { status: "pending" }
  | { status: "not-found" }
  | { status: "no-budget" }
  | { status: "error"; retry: () => void; retrying: boolean }
  | { status: "success"; input: BudgetReviewInput };

/**
 * Everything the budget review panel reads: the dashboard's reads (shared
 * with the page behind, so nothing is fetched twice), the finding, and its
 * rule, polled every second while it runs. A rule approved in this tab is
 * remembered by the action watch, so the panel can still show it after
 * Guardian called it off and the finding let go of it.
 */
export function useBudgetReviewData(findingId: string): BudgetReviewState {
  const dashboard = useDashboardData();
  const detail = useInsight(findingId);
  const watch = useActionWatch();
  // A rule called off no longer hangs on its finding (contract section 9); the watch remembers it.
  const action = useAction(detail.data?.action?.id ?? watch.actionIdFor(findingId));

  if (isApiError(detail.error, "not-found")) return { status: "not-found" };
  if (dashboard.status === "error" || detail.isError) {
    return {
      status: "error",
      retrying: dashboard.status === "error" ? dashboard.retrying : detail.isFetching,
      retry: () => {
        if (dashboard.status === "error") dashboard.retry();
        void detail.refetch();
      },
    };
  }
  if (dashboard.status === "pending" || !detail.data) return { status: "pending" };
  const { data } = dashboard;
  if (!hasBudgetLimit(data.budget)) return { status: "no-budget" };
  return {
    status: "success",
    input: {
      data,
      budget: data.budget,
      insight: detail.data.insight,
      action: action.data ?? detail.data.action,
      stale: data.status.state === "stale",
      now: data.now,
    },
  };
}
