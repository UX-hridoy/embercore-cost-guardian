/**
 * Scenario "all-clear" (data contract, scenario 2; screen 01.4). Nothing
 * is wasted: every GPU is doing real work. A separate $25,000 budget is
 * 71% spent ($17,800.00) and on track: at $748.80 a day November ends
 * near $22,790, 0.9× the pace. The month's closed idle findings are the
 * same as Monday's (Done), so the Saved card reads "5 actions"; nothing
 * needs you and nothing is watched.
 */
import type { MockState } from "../state";
import { CURRENT_USER, createState, monthlyBudget } from "./build";
import { buildDoneFindings } from "./done-findings";
import { TRAINING, buildResource } from "./fleet";
import { MONDAY_FIGURES, MONDAY_RESOURCES } from "./monday-morning";
import { PERIOD_START, minutesAgo } from "./timeline";

/** Bar heights of the Figma Spend Chart "On track", days 1 to 23. */
const ON_TRACK_SHAPE = [
  36, 41, 33, 30, 39, 44, 38, 40, 47, 43, 35, 42, 51, 48, 45, 53, 55, 49, 47, 57, 60, 63, 66,
];

/** Screen 01.4's figures, in cents. */
export const ALL_CLEAR_FIGURES = {
  limit: 25_000,
  spentCents: 1_780_000,
  todayCents: 25_168,
  savedThisPeriodCents: 124_000,
  ledgerCents: {
    clu_02: 658_600, // training-cluster-2
    clu_01: 569_600, // prod-inference
    clu_03: 356_000, // finetune-llama-70b
    inst_e5a1: 195_800, // eval-runner
  },
} as const;

/** Builds the all-clear state. */
export function buildAllClear(): MockState {
  const done = buildDoneFindings({ withBudget: false });
  return createState({
    scenarioId: "all-clear",
    machines: [
      ...buildResource("trainingCluster2", {
        behavior: { ...TRAINING, gpu: 88 },
        lastActivityAt: minutesAgo(10),
        facts: { jobState: "running" },
      }),
      ...buildResource("finetuneLlama", MONDAY_RESOURCES.finetuneLlama),
      ...buildResource("prodInference", MONDAY_RESOURCES.prodInference),
      ...buildResource("evalRunner", {
        behavior: { gpu: 58, vramGb: 44, cpu: 35, networkMBps: 6, powerWatts: 260, processes: [] },
        lastActivityAt: minutesAgo(5),
      }),
      ...done.machines,
    ],
    insights: done.insights,
    actions: done.actions,
    activity: [
      ...done.activity,
      {
        id: "evt_101",
        timestamp: new Date(PERIOD_START).toISOString(),
        actor: CURRENT_USER,
        kind: "setting-changed",
        message: "Sam set a monthly budget of $25,000",
        refs: { insightId: null, actionId: null, resourceIds: ["bud_01"] },
      },
    ],
    budget: monthlyBudget({
      limit: ALL_CLEAR_FIGURES.limit,
      ledgerCents: { ...ALL_CLEAR_FIGURES.ledgerCents },
      todayCents: ALL_CLEAR_FIGURES.todayCents,
      dayWeights: ON_TRACK_SHAPE,
      savedByWeekCents: MONDAY_FIGURES.savedByWeekCents,
      savedPreviousPeriodCents: MONDAY_FIGURES.savedPreviousPeriodCents,
    }),
  });
}
