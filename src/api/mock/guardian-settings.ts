/**
 * Guardian settings (contract section 8): read them, pause and resume,
 * change the idle rule. Autonomy and protection have their own functions
 * in `settings.ts`; this view gathers them for the Guardrails page.
 */
import type { GuardianSettings, GuardianStatus, UpdateGuardianSettingsRequest } from "../schemas";
import { logEvent } from "./log";
import type { MockState } from "./state";
import { dataUpdatedAt, isStale, resourceOf } from "./views";
import { firstName } from "./words";

const iso = (time: number) => new Date(time).toISOString();
const HOUR = 3_600_000;

/**
 * The header's Agent Status (contract section 8a): paused when a person
 * paused Guardian, stale when the newest measurements are older than the
 * "Ignore data older than" setting, live otherwise. The agent evaluates
 * whenever measurements arrive, so its last check is the newest data's
 * time, or the pause, whichever is earlier.
 *
 * Before Guardian has `idleForHours` of measurements since it was switched
 * on, it cannot call anything idle: `firstCheckAt` says when it can (first
 * use, screen 01.2).
 *
 * "offline" is not produced here: when the backend cannot be reached, as
 * in the load-error scenario, this request fails like every other read and
 * the screen shows the offline tone for that network error.
 */
export function guardianStatusView(state: MockState, now: number): GuardianStatus {
  const updatedAt = dataUpdatedAt(state, now);
  const { paused, pausedAt } = state.settings;
  const tone = paused ? "paused" : isStale(state, now) ? "stale" : "live";
  return {
    state: tone,
    dataUpdatedAt: iso(updatedAt),
    lastCheckAt: iso(paused && pausedAt !== null ? Math.min(pausedAt, updatedAt) : updatedAt),
    switchedOnAt: iso(state.settings.switchedOnAt),
    switchedOnBy: state.settings.switchedOnBy,
    firstCheckAt: iso(state.settings.switchedOnAt + state.settings.idleRule.idleForHours * HOUR),
  };
}

/** The autonomy rows in the order screen 04.1 lists them. */
const AUTONOMY_ORDER = ["snapshot-and-stop", "graceful-stop-job", "delete-storage", "notify"];

/** The settings as the contract describes them. */
export function guardianSettingsView(state: MockState): GuardianSettings {
  const { settings } = state;
  const protectedIds = [...state.instances.values()]
    .filter((record) => record.instance.protected)
    .map(resourceOf);
  return {
    paused: settings.paused,
    pausedBy: settings.pausedBy,
    pausedAt: settings.pausedAt === null ? null : new Date(settings.pausedAt).toISOString(),
    idleRule: { ...settings.idleRule },
    autonomy: AUTONOMY_ORDER.flatMap((type) => {
      const setting = [...state.autonomy.values()].find((entry) => entry.actionType === type);
      return setting ? [setting] : [];
    }),
    protectedResourceIds: [...new Set(protectedIds)],
  };
}

/**
 * Pauses or resumes Guardian, or changes the idle rule. Pausing stops new
 * findings and proposals; everything that exists stays as it is.
 */
export function updateGuardianSettings(
  state: MockState,
  now: number,
  change: UpdateGuardianSettingsRequest,
): GuardianSettings {
  const { settings } = state;
  const who = firstName(state.currentUser);
  const refs = { insightId: null, actionId: null, resourceIds: [] };
  if (change.paused !== undefined && change.paused !== settings.paused) {
    state.settings = change.paused
      ? { ...settings, paused: true, pausedBy: state.currentUser, pausedAt: now }
      : { ...settings, paused: false, pausedBy: null, pausedAt: null, resumedAt: now };
    logEvent(state, {
      at: now,
      actor: state.currentUser,
      kind: "setting-changed",
      message: change.paused ? `${who} paused Guardian` : `${who} resumed Guardian`,
      refs,
    });
  }
  if (change.idleRule) {
    state.settings = {
      ...state.settings,
      idleRule: { ...state.settings.idleRule, ...change.idleRule },
    };
    logEvent(state, {
      at: now,
      actor: state.currentUser,
      kind: "setting-changed",
      message: `${who} changed when something counts as idle`,
      refs,
    });
  }
  return guardianSettingsView(state);
}
