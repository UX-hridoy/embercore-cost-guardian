/**
 * Scenario "first-use" (screen 01.2). Sam switched Guardian on for
 * llm-research at 07:34, 30 minutes before the demo starts. Guardian needs
 * `idleForHours` (2 hours) of measurements before it can call anything
 * idle, so there are no findings yet and its first check is at 09:34. No
 * budget is set; the project's spend so far this month is recorded as on
 * Monday ($8,240.00). Nothing has been saved, and there is no previous
 * period to compare with.
 */
import type { MockState } from "../state";
import { CURRENT_USER, createState, monthlyBudget } from "./build";
import { TRAINING, buildResource } from "./fleet";
import { MONDAY_FIGURES, MONDAY_RESOURCES, OVER_PACE_SHAPE } from "./monday-morning";
import { minutesAgo } from "./timeline";

/** When Sam switched Guardian on: 07:34. */
export const SWITCHED_ON_AT = minutesAgo(30);

/** Builds the first-use state. */
export function buildFirstUse(): MockState {
  return createState({
    scenarioId: "first-use",
    machines: [
      ...buildResource("trainingCluster2", {
        behavior: { ...TRAINING, gpu: 88 },
        lastActivityAt: minutesAgo(10),
        facts: { jobState: "running" },
      }),
      ...buildResource("finetuneLlama", MONDAY_RESOURCES.finetuneLlama),
      ...buildResource("prodInference", MONDAY_RESOURCES.prodInference),
      ...buildResource("evalRunner", MONDAY_RESOURCES.evalRunner),
    ],
    budget: monthlyBudget({
      limit: null,
      ledgerCents: { ...MONDAY_FIGURES.ledgerCents },
      todayCents: MONDAY_FIGURES.todayCents,
      dayWeights: OVER_PACE_SHAPE,
      savedByWeekCents: [0, 0, 0, 0],
      savedPreviousPeriodCents: null,
    }),
    settings: { switchedOnAt: SWITCHED_ON_AT, switchedOnBy: CURRENT_USER },
    activity: [
      {
        id: "evt_240",
        timestamp: new Date(SWITCHED_ON_AT).toISOString(),
        actor: CURRENT_USER,
        kind: "setting-changed",
        message: "Sam switched on Cost Guardian for llm-research",
        refs: { insightId: null, actionId: null, resourceIds: [] },
      },
    ],
  });
}
