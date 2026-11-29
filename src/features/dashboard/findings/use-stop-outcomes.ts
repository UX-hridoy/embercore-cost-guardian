"use client";

import { useMemo } from "react";

import { useActions } from "../../shared/queries/use-actions";
import { stopOutcome, type FindingBadge, type FindingRowView } from "../model/finding-rows";

/**
 * The Outcome badges of the completed stops on one page of rows: "Stopped"
 * when a person approved, "Automatic" when Guardian acted on its own. Only
 * the action knows who approved, so the visible rows' actions are read
 * (one page at most, and cached). Returns undefined for a stop still loading.
 */
export function useStopOutcomes(
  rows: readonly FindingRowView[],
): (actionId: string) => FindingBadge | undefined {
  const ids = useMemo(
    () => rows.flatMap((row) => (row.stopActionId ? [row.stopActionId] : [])),
    [rows],
  );
  const approvedBy = new Map(
    useActions(ids).flatMap((query) =>
      query.data ? [[query.data.id, query.data.approvedBy] as const] : [],
    ),
  );
  return (actionId) =>
    approvedBy.has(actionId) ? stopOutcome(approvedBy.get(actionId) ?? null) : undefined;
}
