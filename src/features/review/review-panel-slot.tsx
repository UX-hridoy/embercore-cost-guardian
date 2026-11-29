import { Suspense } from "react";

import { BrowserOnly } from "../shared/browser-only";
import { ReviewPanel } from "./review-panel";

/**
 * Where a page puts the review panel. It is apart from the page's own
 * content, so the panel stays open while the page behind it reloads its
 * figures (after a stop, the dashboard refreshes under the panel).
 */
export function ReviewPanelSlot() {
  return (
    <Suspense fallback={null}>
      <BrowserOnly>
        <ReviewPanel />
      </BrowserOnly>
    </Suspense>
  );
}
