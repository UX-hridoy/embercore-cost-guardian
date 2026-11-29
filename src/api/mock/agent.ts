/**
 * The simulated agent: the rules from `plan/agent-behavior.md` as plain
 * functions. It judges a finding (confidence, blockers, whether to
 * propose) and works out how an approved action unfolds over time.
 *
 * Nothing here runs on a timer. An action's progress is a function of the
 * moment it was approved and the current time, so polling shows the steps
 * advancing and a test can jump to any moment with a fake clock.
 */
import type { ActionType, Blocker, Confidence, Evidence, Instance, InsightType } from "../schemas";
import { isRunningAt } from "./billing";
import type { ActionPlan, ActionRecord, InstanceRecord, RecheckOutcome } from "./state";
import { ago, firstName } from "./words";

const SECOND = 1000;
const MINUTE = 60 * SECOND;

/**
 * Data older than this is stale: no new proposals, no approvals. The
 * default of the "Ignore data older than" setting; the setting decides.
 */
export const STALE_AFTER_MINUTES = 10;
/** How long Embercore holds the same GPUs after a stop: the undo window. */
export const UNDO_WINDOW_MS = 10 * MINUTE;
/** Someone active this recently blocks a stop. */
const RECENT_ACTIVITY_MS = 30 * MINUTE;
/** A machine younger (or restarted more recently) than this may still be loading. */
export const JUST_STARTED_MS = 30 * MINUTE;

/** One step as the screens word it, with the estimate the panel shows (null: none shown). */
export type StepTemplate = { label: string; estimatedSeconds: number | null };

/**
 * The four steps of Snapshot & stop (screens 02.1 to 02.3). "{instances}"
 * becomes "3 instances" or "instance".
 */
export const SNAPSHOT_AND_STOP_STEPS: readonly StepTemplate[] = [
  { label: "Re-check that it is still idle", estimatedSeconds: 5 },
  { label: "Take a snapshot of the disk", estimatedSeconds: 120 },
  { label: "Stop the {instances}", estimatedSeconds: 60 },
  { label: "Confirm billing has stopped and log the action", estimatedSeconds: null },
];

/**
 * The four steps of a graceful job stop at the budget (screens 03.1 to
 * 03.4). "{trigger}" becomes "$9,500" and "{gpus}" becomes "4 H200s".
 */
export const GRACEFUL_STOP_STEPS: readonly StepTemplate[] = [
  { label: "Tell you when spend reaches {trigger}", estimatedSeconds: null },
  { label: "Send a stop signal and wait for the job to save", estimatedSeconds: 300 },
  { label: "Stop the {gpus}", estimatedSeconds: 60 },
  { label: "Confirm billing has stopped and log the action", estimatedSeconds: null },
];

/** The step templates of an action type. */
export function stepsFor(type: ActionType): readonly StepTemplate[] {
  return type === "graceful-stop-job" ? GRACEFUL_STOP_STEPS : SNAPSHOT_AND_STOP_STEPS;
}

/**
 * The three steps of an undo (screens 02.5, 02.6 and 02.19), word for word
 * for a cluster. The screens show no estimate for them.
 */
export function undoStepLabels(machineCount: number): readonly [string, string, string] {
  const one = machineCount === 1;
  return [
    "Check the GPUs are still held for you",
    one
      ? "Start the instance from its disk"
      : `Start the ${machineCount} instances from their disk`,
    one ? "Confirm it is running and log the undo" : "Confirm they are running and log the undo",
  ];
}

/**
 * How long each undo step takes, in seconds: together the "took 1 min 40 s"
 * of screen 02.6. The machines run again when step 2 ends.
 */
export const UNDO_STEP_SECONDS = [4, 90, 6] as const;

/**
 * How a Snapshot & stop really goes. The steps add up to the 2 min 48 s
 * that screen 02.3 reports.
 */
export const DEFAULT_PLAN: ActionPlan = {
  stepSeconds: [4, 114, 46, 4],
  failure: null,
  undo: { stepSeconds: UNDO_STEP_SECONDS, failure: null },
  race: null,
  triggerSpend: null,
};

/**
 * How a graceful job stop goes once spend has reached its trigger: the job
 * saves, then stops. The steps add up to the 4 min 10 s of screen 03.4.
 */
export function gracefulStopPlan(triggerSpend: number): ActionPlan {
  return { ...DEFAULT_PLAN, stepSeconds: [0, 190, 56, 4], triggerSpend };
}

/** The facts the agent judges a finding from. */
export type FindingFacts = {
  instances: readonly Instance[];
  evidence: readonly Evidence[];
  /** Age of the newest measurement. */
  dataAgeMinutes: number;
  /** The "Ignore data older than" setting. Default 10. */
  staleAfterMinutes?: number;
  /** Last login, notebook run or API call. */
  lastActivityAt: number | null;
  /** True when only some machines of a multi-machine job are quiet. */
  partialCluster?: boolean;
  now: number;
};

/** What the agent decides about a finding. */
export type Judgement = {
  type: Extract<InsightType, "idle" | "unused-commitment">;
  confidence: Confidence;
  blockedBy: Blocker | null;
  limitedSignals: boolean;
  /** Whether a Snapshot & stop may be attached. */
  proposes: boolean;
};

/** How many of the five signals meet their idle rule. */
export function agreeingSignals(evidence: readonly Evidence[]): number {
  return evidence.filter((signal) => signal.passes === true).length;
}

/**
 * Confidence counted from the signals: all 5 is High, 3 or 4 is Medium,
 * fewer is Low. Capped at Medium when the guest agent is missing.
 */
export function confidenceFor(agreeing: number, limitedSignals: boolean): Confidence {
  const level: Confidence = agreeing >= 5 ? "high" : agreeing >= 3 ? "medium" : "low";
  return limitedSignals && level === "high" ? "medium" : level;
}

/** The first blocker that applies, in the order of agent-behavior.md; null if none. */
export function blockerFor(facts: FindingFacts): Blocker | null {
  const { instances, now } = facts;
  if (instances.some((instance) => instance.protected)) return "protected";
  if (instances.some((instance) => instance.workloadType === "serving")) return "serving";
  if (instances.some((instance) => instance.jobState === "queued")) return "job-queued";
  if (facts.lastActivityAt !== null && now - facts.lastActivityAt < RECENT_ACTIVITY_MS) {
    return "recent-activity";
  }
  if (facts.partialCluster) return "partial-cluster";
  if (instances.some((instance) => now - Date.parse(instance.startedAt) < JUST_STARTED_MS)) {
    return "just-started";
  }
  if (facts.dataAgeMinutes > (facts.staleAfterMinutes ?? STALE_AFTER_MINUTES)) return "stale-data";
  return null;
}

/**
 * Judges a finding. A proposal is made only when nothing blocks it, the
 * confidence is Medium or High, and stopping would save money (reserved
 * capacity is reported as an unused commitment instead).
 */
export function judgeFinding(facts: FindingFacts): Judgement {
  const limitedSignals = facts.instances.some((instance) => !instance.guestAgent);
  const confidence = confidenceFor(agreeingSignals(facts.evidence), limitedSignals);
  const blockedBy = blockerFor(facts);
  const reserved = facts.instances.some((instance) => instance.capacityType === "reserved");
  const type = reserved ? "unused-commitment" : "idle";
  return {
    type,
    confidence,
    blockedBy,
    limitedSignals,
    proposes: type === "idle" && blockedBy === null && confidence !== "low",
  };
}

/** Why the agent refuses to act on stale data, as edge case A12 words it. */
export function staleMessage(dataAgeMinutes: number): string {
  const minutes = Math.floor(dataAgeMinutes);
  return `Data is ${minutes} minutes old. Guardian won’t act until it is fresh.`;
}

/** When a machine stopped, if it is not running at `at`. */
function stoppedSince(machine: InstanceRecord, at: number): number | null {
  if (isRunningAt(machine, at)) return null;
  const ends = machine.running.flatMap((interval) =>
    interval.to !== null && interval.to <= at ? [interval.to] : [],
  );
  return ends.length ? Math.max(...ends) : null;
}

/** The words of a re-check that found the machines protected. */
export const PROTECTED_MESSAGE = "Protected. Guardian will not act. Nothing was changed.";

/**
 * The checks every action runs before it acts, idle stop and budget pause
 * alike: not protected, not a serving workload, not already stopped, and
 * the data fresh. null when they all pass.
 */
function standingRules(
  machines: readonly InstanceRecord[],
  at: number,
  data: DataFreshness,
): Extract<RecheckOutcome, { passed: false }> | null {
  if (machines.some((machine) => machine.instance.protected)) {
    return { passed: false, reason: "protected", message: PROTECTED_MESSAGE };
  }
  if (machines.some((machine) => machine.instance.workloadType === "serving")) {
    return {
      passed: false,
      reason: "serving",
      message: "Serving endpoint. Guardian never stops it. Nothing was changed.",
    };
  }
  const stopped = machines.find((machine) => stoppedSince(machine, at) !== null);
  if (stopped) {
    const since = stoppedSince(stopped, at) ?? at;
    const who = stopped.stoppedBy ? ` by ${firstName(stopped.stoppedBy)}` : "";
    return {
      passed: false,
      reason: "stopped-by-other",
      message: `Already stopped${who} ${ago(at - since)} ago.`,
    };
  }
  const age = data.ageMinutesAt(at);
  if (age > data.staleAfterMinutes) {
    return {
      passed: false,
      reason: "stale-data",
      message: `Data is ${Math.floor(age)} minutes old. Nothing was changed.`,
    };
  }
  return null;
}

/**
 * The re-check of a Snapshot & stop just before acting (step 1): the rules
 * run again on the state at that moment. If the machines were protected,
 * serve traffic, were already stopped, became busy or the data went stale,
 * the action is cancelled and nothing is touched.
 */
export function recheck(
  machines: readonly InstanceRecord[],
  at: number,
  data: DataFreshness,
): RecheckOutcome {
  const ruled = standingRules(machines, at, data);
  // Order as before: a protection or a teammate's stop is named before new work.
  if (ruled && ruled.reason !== "stale-data") return ruled;
  const busy = machines
    .map((machine) => machine.busyFrom)
    .filter((time): time is number => time !== null && time <= at);
  if (busy.length) {
    return {
      passed: false,
      reason: "became-busy",
      message: `It became busy ${ago(at - Math.min(...busy))} ago. Nothing was changed.`,
    };
  }
  return ruled ?? { passed: true };
}

/**
 * The re-check of a budget pause when spend reaches its trigger (contract
 * section 9): the job must not be protected or serving, nor stopped
 * already, the data must be fresh, and spend must still be at or past the
 * trigger. A rule can fire days after it was approved, while nobody is
 * watching, which is exactly when this matters. `spend` is the spend at
 * that moment; left out, the spend check is skipped (it is applied when
 * the verdict is kept, in `world.ts`, which knows the budget).
 */
export function budgetRecheck(
  machines: readonly InstanceRecord[],
  at: number,
  data: DataFreshness,
  spend?: { reached: number; trigger: number },
): RecheckOutcome {
  const ruled = standingRules(machines, at, data);
  if (ruled) return ruled;
  if (spend && spend.reached < spend.trigger) {
    return {
      passed: false,
      reason: "below-trigger",
      message: "Spend is below the trigger again. Nothing was changed.",
    };
  }
  return { passed: true };
}

/** The message of an action cancelled because its machines were protected during the snapshot. */
export const PROTECTED_MID_SNAPSHOT_MESSAGE = "Protected during the snapshot. Nothing was stopped.";

/** How fresh the measurements are at a moment, and the rule they are judged by. */
export type DataFreshness = {
  ageMinutesAt: (at: number) => number;
  staleAfterMinutes: number;
};

/** The moments an approved action passes through, and how it ends. */
export type Timeline = {
  /** Start and end of each step that runs; a step that never starts is absent. */
  steps: { startedAt: number; finishedAt: number }[];
  /** How it ends and when. */
  outcome:
    | { kind: "completed"; at: number; stoppedAt: number }
    | { kind: "failed"; at: number; step: number; message: string }
    | {
        kind: "cancelled";
        at: number;
        step: number;
        message: string;
        reason: Extract<RecheckOutcome, { passed: false }>["reason"];
      };
};

/**
 * Works out the course of the current attempt of an approved action.
 * Snapshot & stop: re-check, snapshot, stop, confirm. A graceful job stop:
 * trigger, save, stop, confirm; its first step lasts until spend reached
 * the trigger, so `triggeredAt` must be known, and it ends with the
 * re-check (no step of its own in the design: step 1 ends as cancelled).
 * The machines are stopped when step 3 ends; the action completes when
 * step 4 ends. A failing step ends the attempt there, with nothing after
 * it run. A planned failure hits the first attempt only, and a retry after
 * a failed stop skips the snapshot, which exists already (B8). A machine
 * protected during the snapshot cancels the action at that moment, before
 * anything is stopped (contract section 9).
 */
export function timelineFor(
  record: ActionRecord,
  machines: readonly InstanceRecord[],
  data: DataFreshness,
): Timeline {
  const start = record.attemptStartedAt ?? record.approvedAt ?? 0;
  const { stepSeconds } = record.plan;
  const failure = record.attempt === 1 ? record.plan.failure : null;
  const steps: Timeline["steps"] = [];
  let cursor = start;
  for (let index = 0; index < stepSeconds.length; index += 1) {
    const failing = failure?.step === index ? failure : null;
    let seconds = failing ? failing.afterSeconds : (stepSeconds[index] ?? 0);
    if (index === 1 && (record.skipSnapshot || record.withoutSnapshot)) seconds = 0;
    let end = cursor + seconds * SECOND;
    if (index === 0 && record.triggeredAt !== null) end = Math.max(end, record.triggeredAt);
    const protectedAt = record.protectedAt;
    if (
      index === 1 &&
      record.action.type === "snapshot-and-stop" &&
      protectedAt !== null &&
      protectedAt >= cursor &&
      protectedAt < end
    ) {
      steps.push({ startedAt: cursor, finishedAt: protectedAt });
      return {
        steps,
        outcome: {
          kind: "cancelled",
          at: protectedAt,
          step: 1,
          message: PROTECTED_MID_SNAPSHOT_MESSAGE,
          reason: "protected",
        },
      };
    }
    steps.push({ startedAt: cursor, finishedAt: end });
    if (index === 0) {
      const check =
        record.recheckResult ??
        (record.action.type === "graceful-stop-job"
          ? budgetRecheck(machines, end, data)
          : recheck(machines, end, data));
      if (!check.passed) {
        return {
          steps,
          outcome: {
            kind: "cancelled",
            at: end,
            step: 0,
            message: check.message,
            reason: check.reason,
          },
        };
      }
    }
    if (failing) {
      return { steps, outcome: { kind: "failed", at: end, step: index, message: failing.message } };
    }
    cursor = end;
  }
  const stoppedAt = steps[2]?.finishedAt ?? cursor;
  return { steps, outcome: { kind: "completed", at: cursor, stoppedAt } };
}

/** How the latest undo of an action goes: its steps, then undone or failed at `at`. */
export type UndoTimeline = {
  requestedAt: number;
  /** Start and end of each step that runs. */
  steps: { startedAt: number; finishedAt: number }[];
  /** When the undo ends: the last step done, or the failing step given up. */
  at: number;
  /** When the machines run again (step 2 done); null if they never do. */
  restartedAt: number | null;
  failure: { step: number; message: string } | null;
};

/**
 * The latest undo request, step by step (about 1 min 40 s). A planned
 * failure hits the first try only, so Retry restart can succeed; a retry
 * starts again at step 1, checking the hold.
 */
export function undoTimelineFor(record: ActionRecord): UndoTimeline | null {
  const requestedAt = record.undoRequests.at(-1);
  if (requestedAt === undefined) return null;
  const failure = record.undoRequests.length === 1 ? record.plan.undo.failure : null;
  const steps: UndoTimeline["steps"] = [];
  let cursor = requestedAt;
  for (let index = 0; index < record.plan.undo.stepSeconds.length; index += 1) {
    const failing = failure?.step === index;
    const end =
      cursor +
      (failing ? failure.afterSeconds : (record.plan.undo.stepSeconds[index] ?? 0)) * SECOND;
    steps.push({ startedAt: cursor, finishedAt: end });
    if (failing) {
      return {
        requestedAt,
        steps,
        at: end,
        restartedAt: null,
        failure: { step: index, message: failure.message },
      };
    }
    cursor = end;
  }
  return {
    requestedAt,
    steps,
    at: cursor,
    restartedAt: steps[1]?.finishedAt ?? cursor,
    failure: null,
  };
}
