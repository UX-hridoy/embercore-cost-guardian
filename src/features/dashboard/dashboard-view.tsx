"use client";

import { useEffect, useId, useRef } from "react";

import { DashboardBanner } from "./dashboard-banner";
import { FindingsSection } from "./findings/findings-section";
import type { DashboardData } from "./model/dashboard-data";
import { emptyMessages, findingRows } from "./model/finding-rows";
import { isStale, pageBanner } from "./model/page-state";
import { statFigures } from "./model/stat-figures";
import { OverviewSection } from "./overview/overview-section";
import { IdleWatchdogCard } from "./zones/idle-watchdog-card";
import { SpendGuardrailsCard } from "./zones/spend-guardrails-card";

/**
 * The dashboard with its data (Figma 01.1), top to bottom: a page-wide
 * banner when Guardian is paused or its data is stale (01.5, 01.6),
 * Overview, the two zones side by side (stacked below 1280px), then
 * Guardian findings.
 */
type DashboardViewProps = {
  data: DashboardData;
  /** True after Resume: focus the Overview heading as soon as the banner has gone. */
  focusOverview?: boolean;
  onResumed?: () => void;
  onOverviewFocused?: () => void;
};

export function DashboardView({
  data,
  focusOverview = false,
  onResumed,
  onOverviewFocused,
}: DashboardViewProps) {
  const bannerId = useId();
  const overviewRef = useRef<HTMLHeadingElement>(null);
  const banner = pageBanner(data);
  // After Resume the banner's button disappears with the banner. Focus goes to the
  // heading of what is now first on the page, instead of falling to the page's top.
  useEffect(() => {
    if (!focusOverview || banner) return;
    overviewRef.current?.focus();
    onOverviewFocused?.();
  }, [focusOverview, banner, onOverviewFocused]);
  // While data is stale, Review buttons are disabled and point at the banner for the reason.
  const blockedReasonId = isStale(data) && banner ? bannerId : undefined;
  return (
    <div className="flex flex-col gap-6 p-6">
      {banner ? <DashboardBanner banner={banner} id={bannerId} onResumed={onResumed} /> : null}
      <OverviewSection figures={statFigures(data)} headingRef={overviewRef} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <IdleWatchdogCard data={data} blockedReasonId={blockedReasonId} />
        <SpendGuardrailsCard data={data} blockedReasonId={blockedReasonId} />
      </div>
      <FindingsSection
        rows={findingRows(data)}
        empty={emptyMessages(data)}
        reviewBlocked={isStale(data)}
        blockedReasonId={blockedReasonId}
      />
    </div>
  );
}
