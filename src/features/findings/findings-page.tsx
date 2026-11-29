import { Suspense } from "react";

import { ReviewPanelSlot } from "../review/review-panel-slot";
import { BrowserOnly } from "../shared/browser-only";
import { FindingsContent } from "./findings-content";
import { FindingsSkeleton } from "./findings-skeleton";

/**
 * The findings page (Figma 01.8, 01.9). Like the dashboard, its data lives
 * in the browser tab, so the page's first HTML is the loading skeleton.
 */
export function FindingsPage() {
  return (
    <>
      <Suspense fallback={<FindingsSkeleton />}>
        <BrowserOnly>
          <FindingsContent />
        </BrowserOnly>
      </Suspense>
      <ReviewPanelSlot />
    </>
  );
}
