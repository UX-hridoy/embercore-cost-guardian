import { Suspense } from "react";

import { BrowserOnly } from "../shared/browser-only";
import { ActivityContent } from "./activity-content";
import { ActivitySkeleton } from "./activity-skeleton";

/**
 * The Activity page (Figma 05.1, 05.2). Its data lives in the browser
 * tab, so the page's first HTML is the loading skeleton.
 */
export function ActivityPage() {
  return (
    <Suspense fallback={<ActivitySkeleton />}>
      <BrowserOnly>
        <ActivityContent />
      </BrowserOnly>
    </Suspense>
  );
}
