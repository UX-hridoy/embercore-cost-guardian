/**
 * The words of the undo toast after a stop (Figma 02.4): "3 H100s stopped",
 * "Snapshot saved. Saving up to $214.88 a day."
 */
import type { Action } from "@/api";

import { formatMoney } from "../../shared/format";

export type StopToastWords = { title: string; detail: string };

export function stopToast(stop: { stoppedTitle: string }, action: Action): StopToastWords {
  const saving = `Saving up to ${formatMoney(action.savingsPerDay)} a day.`;
  return {
    title: stop.stoppedTitle,
    detail: action.withoutSnapshot
      ? `Stopped without a snapshot. ${saving}`
      : `Snapshot saved. ${saving}`,
  };
}
