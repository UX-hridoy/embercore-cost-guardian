/**
 * Scenarios "raced" and "raced-teammate" (edge cases B1 and B2; screens
 * 02.14 and 02.15). Monday morning, but something changes while Sam reviews
 * the hero, before Guardian's data has caught up:
 *
 * - raced: maya@acme.ai starts a new job 40 seconds before the re-check.
 *   The re-check finds the cluster busy (86% GPU) and cancels; nothing changed.
 * - raced-teammate: Priya stops the cluster herself from the Instances page,
 *   with a snapshot, 4 minutes before the re-check. The re-check finds it
 *   already stopped and cancels; the finding says how (`stoppedOutside`).
 *
 * The change is timed back from the re-check, so it reads the same however
 * long the review takes.
 */
import { DEFAULT_PLAN } from "../agent";
import type { MockState } from "../state";
import { TRAINING } from "./fleet";
import { buildMondayMorning } from "./monday-morning";

/** What the cluster does once the new job starts: 86% GPU, as screen 02.14 shows. */
const NEW_JOB = { ...TRAINING, gpu: 86, vramGb: 58, cpu: 68, networkMBps: 36, powerWatts: 620 };

/** Builds the raced state: the cluster becomes busy just before the re-check. */
export function buildRaced(): MockState {
  return buildMondayMorning({
    scenarioId: "raced",
    hero: {
      plan: {
        ...DEFAULT_PLAN,
        race: {
          kind: "became-busy",
          secondsBeforeRecheck: 40,
          behavior: NEW_JOB,
          by: "maya@acme.ai",
        },
      },
    },
  });
}

/** Builds the raced-teammate state: Priya stops the cluster first. */
export function buildRacedTeammate(): MockState {
  return buildMondayMorning({
    scenarioId: "raced-teammate",
    hero: {
      plan: {
        ...DEFAULT_PLAN,
        race: {
          kind: "stopped-by-other",
          secondsBeforeRecheck: 240,
          by: "priya@acme.ai",
          via: "instances-page",
          withSnapshot: true,
        },
      },
    },
  });
}
