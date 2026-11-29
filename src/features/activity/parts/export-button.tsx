"use client";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import type { ActivityFilter } from "@/api";

import { useActivityLog } from "../../shared/queries/use-activity-log";
import { useActivityExport } from "../export/use-activity-export";
import type { ActivityFilters } from "../model/filters";

/** Why Export is switched off when the view has no rows. */
export const NOTHING_TO_EXPORT = "Nothing to export for this view.";

type ExportButtonProps = {
  filters: ActivityFilters;
  apiFilter: Omit<ActivityFilter, "before" | "limit">;
};

/**
 * Export on the Activity toolbar (05.1, decision 79): downloads the current
 * view as CSV. It reads the same log query as the page, so it knows when
 * the view is empty without asking again; then it is switched off with its
 * reason on hover and keyboard focus (a switched-off button cannot take
 * focus, so a wrapper does). While rows are gathered it shows the kit's
 * loading state, and a status line tells screen readers what is happening.
 */
export function ExportButton({ filters, apiFilter }: ExportButtonProps) {
  const log = useActivityLog(apiFilter);
  const exporter = useActivityExport(filters, apiFilter);
  const empty = log.isSuccess && !log.data.pages.some((page) => page.events.length);

  if (empty) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          {/* Focusable, so keyboard users reach the reason too; the tooltip describes it while open. */}
          <span
            role="button"
            tabIndex={0}
            aria-disabled="true"
            aria-label="Export"
            className="focus-visible:ring-ring/55 focus-visible:ring-focus rounded-lg outline-none"
          >
            <Button variant="outline" size="sm" disabled tabIndex={-1} aria-hidden="true">
              Export
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent>{NOTHING_TO_EXPORT}</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <>
      <Button variant="outline" size="sm" loading={exporter.isExporting} onClick={exporter.run}>
        Export
      </Button>
      <span role="status" className="sr-only">
        {exporter.isExporting ? "Preparing the export" : ""}
      </span>
    </>
  );
}
