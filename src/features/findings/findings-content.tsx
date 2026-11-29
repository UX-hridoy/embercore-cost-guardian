"use client";

import { StateMessage } from "@/components/guardian/state-message/state-message";

import { useReportBusy } from "../shell/busy-context";
import { FindingsSkeleton } from "./findings-skeleton";
import { FindingsView } from "./findings-view";
import { useFindingsData } from "./use-findings-data";

/** Chooses what the findings page shows: loading, the error, or the table. */
export function FindingsContent() {
  const state = useFindingsData();
  useReportBusy(state.status === "pending");

  if (state.status === "pending") return <FindingsSkeleton />;
  if (state.status === "error") {
    // As on the dashboard (01.7): no rows at all, not even older ones.
    return (
      <div role="alert" className="p-6">
        <div className="flex flex-col items-center py-24">
          <StateMessage
            tone="danger"
            level={2}
            title="Couldn’t load Guardian findings"
            detail="No findings are shown, because they could be out of date."
            action={{ label: "Try again", onClick: state.retry, loading: state.retrying }}
            className="w-120"
          />
        </div>
      </div>
    );
  }
  return <FindingsView data={state.data} />;
}
