"use client";

import { useState } from "react";

import { useReportBusy } from "../shell/busy-context";
import { DashboardError } from "./dashboard-error";
import { DashboardSkeleton } from "./dashboard-skeleton";
import { DashboardView } from "./dashboard-view";
import { useDashboardData } from "./use-dashboard-data";

/** Chooses what the dashboard shows: loading, the error, or the figures. */
export function DashboardContent() {
  const state = useDashboardData();
  // Set by Resume: the banner and its focused button are gone, so focus moves to the
  // Overview heading once the figures are back (the page may reload them first).
  const [focusOverview, setFocusOverview] = useState(false);
  useReportBusy(state.status === "pending");

  if (state.status === "pending") return <DashboardSkeleton />;
  if (state.status === "error") {
    return <DashboardError retry={state.retry} retrying={state.retrying} />;
  }
  return (
    <DashboardView
      data={state.data}
      focusOverview={focusOverview}
      onResumed={() => setFocusOverview(true)}
      onOverviewFocused={() => setFocusOverview(false)}
    />
  );
}
