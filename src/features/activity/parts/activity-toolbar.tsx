"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { ActivityFilter } from "@/api";

import { PERIOD_OPTIONS, type ActivityFilters, type PeriodFilter } from "../model/filters";
import { ExportButton } from "./export-button";

type ActivityToolbarActionsProps = {
  /** The current view: who acted and over what period. Export downloads exactly this. */
  filters: ActivityFilters;
  /** The same view as the API reads it. */
  apiFilter: Omit<ActivityFilter, "before" | "limit">;
  onPeriodChange: (period: PeriodFilter) => void;
};

/**
 * The right end of the Activity toolbar (05.1): the period select and
 * Export, which downloads the current view as CSV (`export-button.tsx`).
 */
export function ActivityToolbarActions({
  filters,
  apiFilter,
  onPeriodChange,
}: ActivityToolbarActionsProps) {
  return (
    <>
      <Select
        value={filters.period}
        onValueChange={(value) => onPeriodChange(value as PeriodFilter)}
      >
        <SelectTrigger appearance="button" size="sm" aria-label="Period">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PERIOD_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <ExportButton filters={filters} apiFilter={apiFilter} />
    </>
  );
}
