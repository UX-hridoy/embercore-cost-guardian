"use client";

import { useQuery } from "@tanstack/react-query";

import type { Action } from "@/api";

import { useDataLayer } from "../data-layer";
import { queryKeys } from "./query-keys";

/** How often a running action is read again: its steps move by the second. */
export const ACTION_POLL_MS = 1000;

/** True while an action is moving on its own: its steps or its undo steps are running. */
export function isActionMoving(action: Pick<Action, "status"> | undefined): boolean {
  return action?.status === "running" || action?.status === "undoing";
}

/**
 * One action. While it runs or is being undone it is read again every
 * second (the library's interval option), and polling stops by itself
 * once it ends. Pass `null` to wait until the id is known.
 */
export function useAction(id: string | null) {
  const { api } = useDataLayer();
  return useQuery({
    queryKey: queryKeys.actions.detail(id ?? ""),
    queryFn: () => api.getAction(id ?? ""),
    enabled: id !== null,
    refetchInterval: (query) => (isActionMoving(query.state.data) ? ACTION_POLL_MS : false),
  });
}
