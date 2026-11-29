/**
 * Every mock scenario: an id, the words a demo switcher shows, and how to
 * build its state. To add one, write a `build…` function in this folder and
 * list it here; see `src/api/README.md`.
 */
import type { Scenario } from "../../schemas";
import type { MockState } from "../state";
import { buildAllClear } from "./all-clear";
import { buildAutomaticOvernight } from "./automatic-overnight";
import { buildBlockedFindings } from "./blocked-findings";
import {
  buildBudgetDayCheckpoint,
  buildBudgetDayNoCheckpoint,
  buildBudgetRuleNoCheckpoint,
} from "./budget-day";
import { buildBusyGpu } from "./busy-gpu";
import { buildFirstUse } from "./first-use";
import { buildLimitedSignals } from "./limited-signals";
import { buildLoadError } from "./load-error";
import { buildLoadingSlow } from "./loading-slow";
import { buildMediumConfidence } from "./medium-confidence";
import { buildMondayMorning } from "./monday-morning";
import { buildNoBudget } from "./no-budget";
import { buildOnTrack } from "./on-track";
import { buildOverBudget } from "./over-budget";
import { buildPaused } from "./paused";
import { buildRaced, buildRacedTeammate } from "./raced";
import { buildReservedAndSpot } from "./reserved-and-spot";
import { buildScratchDisk } from "./scratch-disk";
import { buildSnapshotFailure } from "./snapshot-failure";
import { buildStaleData } from "./stale-data";
import { buildStopFailed } from "./stop-failed";
import { buildStressTest } from "./stress-test";
import { buildUndoFailed } from "./undo-failed";

/** A scenario and how to build it. */
export type ScenarioDefinition = Scenario & { build: () => MockState };

export const SCENARIOS: readonly ScenarioDefinition[] = [
  {
    id: "monday-morning",
    name: "Monday morning",
    description:
      "3 idle H100s ready to stop. The budget is 82% spent and runs out around Wednesday afternoon; a pause rule at $9,500 is proposed.",
    build: () => buildMondayMorning(),
  },
  {
    id: "all-clear",
    name: "All clear",
    description: "Nothing is wasted. $17,800 of a $25,000 budget, on track for November.",
    build: buildAllClear,
  },
  {
    id: "first-use",
    name: "First use",
    description:
      "Guardian was switched on 30 minutes ago. It needs 2 hours of measurements, so there are no findings yet, and no budget is set.",
    build: buildFirstUse,
  },
  {
    id: "loading-slow",
    name: "Slow loading",
    description:
      "Monday morning with a 3 second wait on every request, to see the loading skeletons.",
    build: buildLoadingSlow,
  },
  {
    id: "load-error",
    name: "Load error",
    description: "Every read fails with a network error, to see the error state and Try again.",
    build: buildLoadError,
  },
  {
    id: "stale-data",
    name: "Stale data",
    description: "Data is 12 minutes old. Approving is refused until it is fresh.",
    build: buildStaleData,
  },
  {
    id: "paused",
    name: "Guardian paused",
    description: "Sam paused Guardian at 07:14. No new findings; existing ones stay.",
    build: buildPaused,
  },
  {
    id: "blocked-findings",
    name: "Watching five",
    description:
      "Quiet resources Guardian will not touch: protected, serving, queued job, part of a job, recently used.",
    build: buildBlockedFindings,
  },
  {
    id: "busy-gpu",
    name: "Busy GPU",
    description:
      "Low GPU use but busy CPU and network: a low-confidence finding, so no action is proposed.",
    build: buildBusyGpu,
  },
  {
    id: "medium-confidence",
    name: "Medium confidence",
    description: "The idle cluster's network still moves 4.2 MB/s: 4 of 5 signals agree.",
    build: buildMediumConfidence,
  },
  {
    id: "limited-signals",
    name: "Limited signals",
    description:
      "The idle cluster has no helper program, so logins can't be read. Capped at Medium.",
    build: buildLimitedSignals,
  },
  {
    id: "scratch-disk",
    name: "Scratch disk",
    description: "340 GB on the idle cluster's scratch disk would be erased by a stop.",
    build: buildScratchDisk,
  },
  {
    id: "reserved-and-spot",
    name: "Reserved and spot",
    description:
      "3 reserved H100s unused (stopping saves nothing) and 2 idle spot H100s with a stop proposed.",
    build: buildReservedAndSpot,
  },
  {
    id: "snapshot-failure",
    name: "Snapshot failure",
    description:
      "Monday morning, but the stop fails at the snapshot step. Nothing is stopped. Retry works.",
    build: buildSnapshotFailure,
  },
  {
    id: "stop-failed",
    name: "Stop failed",
    description:
      "The snapshot works but the stop times out. Still running, still billed. Retry works.",
    build: buildStopFailed,
  },
  {
    id: "raced",
    name: "Became busy",
    description:
      "Approve the stop: a new job started 40 seconds before the re-check. Nothing changes.",
    build: buildRaced,
  },
  {
    id: "raced-teammate",
    name: "Already stopped",
    description: "Approve the stop: Priya stopped the cluster 4 minutes before the re-check.",
    build: buildRacedTeammate,
  },
  {
    id: "undo-failed",
    name: "Undo failed",
    description: "Stop, then undo: the first restart fails and the snapshot is kept. Retry works.",
    build: buildUndoFailed,
  },
  {
    id: "automatic-overnight",
    name: "Stopped automatically",
    description: "Automatic mode stopped the idle cluster at 03:12. The undo window has passed.",
    build: buildAutomaticOvernight,
  },
  {
    id: "budget-day",
    name: "Budget at 95%",
    description:
      "Spend passed 95%. Guardian proposes stopping finetune-llama-70b from its checkpoint.",
    build: buildBudgetDayCheckpoint,
  },
  {
    id: "budget-day-no-checkpoint",
    name: "Budget at 95%, no checkpoint",
    description: "As Budget at 95%, but Guardian can't see where the job saves its progress.",
    build: buildBudgetDayNoCheckpoint,
  },
  {
    id: "budget-rule-no-checkpoint",
    name: "Pause rule, no checkpoint",
    description:
      "Monday at 82%, but Guardian can't see where finetune-llama-70b saves. The rule waits for $9,500.",
    build: buildBudgetRuleNoCheckpoint,
  },
  {
    id: "over-budget",
    name: "Over budget",
    description: "Over the $10,000 limit by $12.40. Hard stop is off, so nothing was stopped.",
    build: buildOverBudget,
  },
  {
    id: "on-track",
    name: "On track",
    description: "The budget was raised to $14,000: 59% spent and not forecast to run out.",
    build: buildOnTrack,
  },
  {
    id: "no-budget",
    name: "No budget",
    description: "No budget is set: spend is shown, with no pace or forecast. Set one to see it.",
    build: buildNoBudget,
  },
  {
    id: "stress-test",
    name: "Stress test",
    description:
      "Long names, six-figure amounts, 8 clusters in each list and 1,217 findings, to check nothing overflows.",
    build: buildStressTest,
  },
];

/** The scenario a fresh tab starts with. */
export const DEFAULT_SCENARIO_ID = "monday-morning";

/** A scenario by id, or undefined. */
export function findScenario(id: string): ScenarioDefinition | undefined {
  return SCENARIOS.find((scenario) => scenario.id === id);
}
