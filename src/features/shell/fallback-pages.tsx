import { CircleAlert, MapPinOff } from "lucide-react";

import { StateMessage } from "@/components/guardian/state-message/state-message";

/**
 * What a page shows when something unexpected breaks while it renders.
 * Used by the route error files in `src/app/`; the sidebar and header stay,
 * so the person can still move to another page.
 *
 * It never shows the error's own text: in production that text can carry
 * internal details, and it means nothing to the person reading it.
 */
export function PageError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="p-6">
      {/* An alert, so screen readers hear that the page they were on broke. */}
      <div role="alert" className="flex flex-col items-center py-24">
        <StateMessage
          tone="danger"
          icon={CircleAlert}
          level={2}
          title="Something went wrong on this page"
          detail="Nothing was changed. Try again, or choose another page in the sidebar."
          action={{ label: "Try again", onClick: onRetry }}
          className="w-120"
        />
      </div>
    </div>
  );
}

/** What an address that matches no page shows, inside the app's frame. */
export function PageNotFound() {
  return (
    <div className="p-6">
      <div className="flex flex-col items-center py-24">
        <StateMessage
          icon={MapPinOff}
          level={2}
          title="This page doesn’t exist"
          detail="Check the address, or choose a page in the sidebar."
          className="w-120"
        />
      </div>
    </div>
  );
}
