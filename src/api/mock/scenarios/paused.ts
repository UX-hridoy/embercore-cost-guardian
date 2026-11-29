/**
 * Scenario "paused" (edge case D4; screen 01.6). Monday morning, but Sam
 * paused Guardian at 07:14. It makes no new findings or proposals until
 * resumed; the existing ones stay as they are and can still be approved.
 */
import type { MockState } from "../state";
import { CURRENT_USER } from "./build";
import { buildMondayMorning } from "./monday-morning";
import { minutesAgo } from "./timeline";

/** When Sam paused Guardian: 07:14, 50 minutes before the demo starts. */
export const PAUSED_AT = minutesAgo(50);

/** Builds the paused state. */
export function buildPaused(): MockState {
  return buildMondayMorning({
    scenarioId: "paused",
    extra: {
      settings: { paused: true, pausedBy: CURRENT_USER, pausedAt: PAUSED_AT },
      activity: [
        {
          id: "evt_250",
          timestamp: new Date(PAUSED_AT).toISOString(),
          actor: CURRENT_USER,
          kind: "setting-changed",
          message: "Sam paused Guardian",
          refs: { insightId: null, actionId: null, resourceIds: [] },
        },
      ],
    },
  });
}
