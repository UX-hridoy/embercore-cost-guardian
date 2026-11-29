import { Suspense } from "react";

import { ReviewPanelSlot } from "../review/review-panel-slot";
import { BrowserOnly } from "../shared/browser-only";
import { DashboardContent } from "./dashboard-content";
import { DashboardSkeleton } from "./dashboard-skeleton";

/**
 * The Cost Guardian dashboard. Its data lives in the browser tab (the
 * mock backend), so the page's first HTML is the loading skeleton and the
 * figures render in the browser.
 */
export function Dashboard() {
  return (
    <>
      <Suspense fallback={<DashboardSkeleton />}>
        <BrowserOnly>
          <DashboardContent />
        </BrowserOnly>
      </Suspense>
      <ReviewPanelSlot />
    </>
  );
}
