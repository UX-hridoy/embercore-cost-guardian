/**
 * Adds rows to the mock's activity log. The words of each row are in
 * `log-rows.ts`; this only stamps the id and the time.
 */
import type { LogRow } from "./log-rows";
import type { MockState } from "./state";

/** A log row to add: the second line and the amount may be left out. */
export type NewLogRow = Omit<LogRow, "detail" | "amount"> &
  Partial<Pick<LogRow, "detail" | "amount">> & { at: number };

/** Adds a row to the activity log. */
export function logEvent(state: MockState, event: NewLogRow): void {
  const { at, ...rest } = event;
  state.nextEventNumber += 1;
  state.activity.push({
    detail: null,
    amount: null,
    ...rest,
    id: `evt_${state.nextEventNumber}`,
    timestamp: new Date(at).toISOString(),
  });
}
