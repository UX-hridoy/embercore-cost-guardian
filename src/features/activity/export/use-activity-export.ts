"use client";

import { useMutation } from "@tanstack/react-query";

import { isApiError, type ActivityFilter } from "@/api";
import { showToast } from "@/components/guardian/toast/toast";
import { toast } from "@/components/ui/sonner";

import { formatCount } from "../../shared/format";
import { useDataLayer } from "../../shared/data-layer";
import type { ActivityFilters } from "../model/filters";
import { activityCsv, exportFileName } from "./activity-csv";
import { collectActivity } from "./collect-activity";
import { downloadTextFile } from "./download-file";

/** What the error toast says when the failure has no words of its own. */
const FALLBACK_ERROR = "Something went wrong while reading the log. Nothing was downloaded.";

/**
 * Export on the Activity page (decision 79). `run()` reads every row of
 * the current view through the API layer, builds the CSV and downloads
 * it, then says how many rows went into the file. If reading fails,
 * nothing is downloaded and an error toast gives the API's plain message.
 * `isExporting` is true while the rows are being gathered.
 */
export function useActivityExport(
  filters: ActivityFilters,
  apiFilter: Omit<ActivityFilter, "before" | "limit">,
) {
  const { api } = useDataLayer();
  const mutation = useMutation({
    mutationFn: async () => {
      const events = await collectActivity(api, apiFilter);
      const fileName = exportFileName(filters);
      downloadTextFile(
        fileName,
        activityCsv(events, window.location.origin),
        "text/csv;charset=utf-8",
      );
      return { count: events.length, fileName };
    },
    onSuccess: ({ count, fileName }) =>
      showToast({
        title: `Exported ${formatCount(count, "activity row")}`,
        detail: fileName,
      }),
    onError: (error) =>
      toast.error("Couldn’t export the activity", {
        description: isApiError(error) ? error.message : FALLBACK_ERROR,
      }),
  });
  return { run: () => mutation.mutate(), isExporting: mutation.isPending };
}
