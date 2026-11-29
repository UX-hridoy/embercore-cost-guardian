/**
 * The words of the toast after a stop (Figma 02.4): "3 H100s stopped",
 * "Snapshot saved. Saving up to $214.88 a day."
 */
import type { Action } from "@/api";

import { formatMoney } from "../../shared/format";

export type StopToastWords = { title: string; detail: string };

/**
 * The toast's words. A budget pause (03.4) has no undo: resuming would
 * trigger the rule again, so its toast says what resuming needs instead.
 */
/** True when the stop can be undone from the toast: only a snapshot & stop holds the GPUs. */
export const toastOffersUndo = (action: Action) => action.type === "snapshot-and-stop";

export function stopToast(stop: { stoppedTitle: string }, action: Action): StopToastWords {
  if (action.type === "graceful-stop-job") {
    return {
      title: stop.stoppedTitle,
      detail: "Its work was saved first. Resuming needs a raised budget.",
    };
  }
  const saving = `Saving up to ${formatMoney(action.savingsPerDay)} a day.`;
  return {
    title: stop.stoppedTitle,
    detail: action.withoutSnapshot
      ? `Stopped without a snapshot. ${saving}`
      : `Snapshot saved. ${saving}`,
  };
}
