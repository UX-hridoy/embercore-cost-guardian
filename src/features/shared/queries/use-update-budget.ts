"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { UpdateBudgetRequest } from "@/api";

import { useDataLayer } from "../data-layer";
import { queryKeys } from "./query-keys";
import { refreshAfterChange } from "./refresh-after-change";

/**
 * Changes the budget (`updateBudget`), for "Raise budget" (board 06.1).
 * A waiting rule's trigger follows the new limit and an open budget
 * finding may close, so everything that shows them is read again.
 */
export function useUpdateBudget(scope: string) {
  const { api } = useDataLayer();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change: UpdateBudgetRequest) => api.updateBudget(scope, change),
    onSuccess: (budget) => {
      queryClient.setQueryData(queryKeys.budget(scope), budget);
      return refreshAfterChange(queryClient);
    },
  });
}
