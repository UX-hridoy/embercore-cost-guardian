"use client";

import { StateMessage } from "@/components/guardian/state-message/state-message";

/**
 * The dashboard when its data cannot be loaded (Figma 01.7). No figure is
 * shown, not even an older one, because it could be out of date. Try again
 * refetches every read. The message is an alert, so it is announced.
 */
export function DashboardError({ retry, retrying }: { retry: () => void; retrying: boolean }) {
  return (
    <div role="alert" className="p-6">
      <div className="flex flex-col items-center py-24">
        <StateMessage
          tone="danger"
          level={2}
          title="Couldn’t load Cost Guardian"
          detail="No numbers are shown, because they could be out of date."
          action={{ label: "Try again", onClick: retry, loading: retrying }}
          className="w-120"
        />
      </div>
    </div>
  );
}
