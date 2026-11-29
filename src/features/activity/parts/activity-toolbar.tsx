"use client";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import { PERIOD_OPTIONS, type PeriodFilter } from "../model/filters";

/** Why Export is switched off: 05.1 does not say what it would produce. */
const EXPORT_REASON = "Export isn’t available in this prototype yet.";

type ActivityToolbarActionsProps = {
  period: PeriodFilter;
  onPeriodChange: (period: PeriodFilter) => void;
};

/**
 * The right end of the Activity toolbar (05.1): the period select and
 * Export. Export stays visibly switched off, because no annotation defines
 * what it produces; its reason shows on hover and on keyboard focus (the
 * switched-off button cannot take focus, so a wrapper does).
 */
export function ActivityToolbarActions({ period, onPeriodChange }: ActivityToolbarActionsProps) {
  return (
    <>
      <Select value={period} onValueChange={(value) => onPeriodChange(value as PeriodFilter)}>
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
      <Tooltip>
        <TooltipTrigger asChild>
          {/* Focusable, so keyboard users reach the reason too; the tooltip describes it while open. */}
          <span
            role="button"
            tabIndex={0}
            aria-disabled="true"
            aria-label="Export"
            className="focus-visible:ring-ring/55 rounded-lg outline-none focus-visible:ring-[3px]"
          >
            <Button variant="outline" size="sm" disabled tabIndex={-1} aria-hidden="true">
              Export
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent>{EXPORT_REASON}</TooltipContent>
      </Tooltip>
    </>
  );
}
