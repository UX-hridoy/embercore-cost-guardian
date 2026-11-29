/**
 * The shape of the mock backend's memory. Like a real backend's database,
 * it holds more than the API shows (the spend ledger, when a machine will
 * wake up); the views in `views.ts` turn it into contract data.
 */
import type {
  Action,
  ActionType,
  ActivityEvent,
  AutonomySetting,
  Budget,
  GpuProcess,
  IdleRule,
  Insight,
  Instance,
  LastActivityKind,
  StoppedVia,
} from "../schemas";

/** What a machine is doing from a moment on, until the next segment. */
export type ProfileSegment = {
  /** When this behavior starts, in milliseconds. The first segment covers all earlier time. */
  from: number;
  gpu: number;
  vramGb: number;
  cpu: number;
  networkMBps: number;
  powerWatts: number;
  /** Programs holding the GPU; null without the guest agent. */
  processes: GpuProcess[] | null;
};

/** A period in which a machine was running and billed. `to` is null while it still runs. */
export type RunningInterval = { from: number; to: number | null };

/** One machine and the facts behind its readings. */
export type InstanceRecord = {
  /** The contract facts. `status` is worked out by the views; the stored one is ignored. */
  instance: Instance;
  vramTotalGb: number;
  /** Its behavior over time, oldest first. */
  profile: ProfileSegment[];
  /** Last login, notebook run or API call, in milliseconds. */
  lastActivityAt: number | null;
  /** What that last activity was and who it came from; null when unknown. */
  lastActivity: { kind: LastActivityKind; by: string } | null;
  /** When it starts working again, if it will (the re-check race, edge case B1). */
  busyFrom: number | null;
  /** Who stopped it outside Guardian, if someone did (edge case B2). */
  stoppedBy: string | null;
  /** When it was running and billed. */
  running: RunningInterval[];
};

/** A finding, plus what its "cost so far" grows from. */
export type InsightRecord = {
  insight: Insight;
  /**
   * `costSoFar` at the scenario's start; it then grows with the billed
   * running time of the finding's machines while they stay idle.
   */
  costAtStart: number;
  /** Whether `costSoFar` grows: only for a finding Guardian counts as waste (not low confidence). */
  accrues: boolean;
  /** From when billed time adds to `costAtStart`. Left out: the scenario's start. */
  accruesFrom?: number;
  /**
   * Set when an undo put the finding back to Watching (contract section 9):
   * Guardian proposes again once the resource has stayed idle long enough.
   */
  reproposal?: Reproposal | null;
};

/** A finding waiting to be proposed again after an undo. */
export type Reproposal = {
  /** When the machines were running again. */
  undoneAt: number;
  /** The undone action, whose proposal is repeated with a new id. */
  fromActionId: string;
};

/**
 * Something that happens to the machines just before the re-check (edge
 * cases B1 and B2). Guardian's data has not caught up yet, so it is
 * revealed when the action is approved, timed back from the re-check.
 */
export type Race =
  | {
      kind: "became-busy";
      secondsBeforeRecheck: number;
      /** What the machines do from then on. */
      behavior: Omit<ProfileSegment, "from">;
      /** Who started the new work. */
      by: string;
    }
  | {
      kind: "stopped-by-other";
      secondsBeforeRecheck: number;
      by: string;
      /** Where they stopped it, and whether they kept a snapshot (screen 02.15). */
      via: StoppedVia;
      withSnapshot: boolean;
    };

/** A step that fails, after some seconds of trying: 1 is the snapshot (or job save), 2 the stop. */
export type StepFailure = { step: 1 | 2; afterSeconds: number; message: string };

/** An undo step that fails: 0 checks the hold, 1 starts the machines, 2 confirms. */
export type UndoStepFailure = { step: 0 | 1 | 2; afterSeconds: number; message: string };

/** How a simulated action will go once approved. */
export type ActionPlan = {
  /** How long each of the four steps really takes, in seconds. */
  stepSeconds: readonly [number, number, number, number];
  /** A failure of the first attempt only, so Retry can be shown working. */
  failure: StepFailure | null;
  /** The restart after an undo: how long each of its three steps takes, and a failure of the first try. */
  undo: { stepSeconds: readonly [number, number, number]; failure: UndoStepFailure | null };
  race: Race | null;
  /** For a budget stop: the spend it waits for, in dollars. null for an idle stop. */
  triggerSpend: number | null;
};

/** How the re-check before acting went. */
export type RecheckOutcome =
  | { passed: true }
  | {
      passed: false;
      reason:
        | "protected"
        | "serving"
        | "stopped-by-other"
        | "became-busy"
        | "stale-data"
        /** A budget pause only: spend is no longer at or past the trigger. */
        | "below-trigger";
      message: string;
    };

/** An action and what has happened to it. */
export type ActionRecord = {
  /** The proposal as created. Status, steps and times are worked out by the views. */
  action: Action;
  /** The machines it acts on. */
  instanceIds: string[];
  plan: ActionPlan;
  /** When it was approved, or when Guardian acted on its own (then `approvedBy` is null). */
  approvedAt: number | null;
  approvedBy: string | null;
  /** 1, then one more per retry of a failed action. */
  attempt: number;
  /** When the current attempt started: the approval, or the latest retry. */
  attemptStartedAt: number | null;
  /** For a budget rule: when spend reached the trigger. Stamped once that moment has passed. */
  triggeredAt: number | null;
  /** True on a retry after a failed stop: the snapshot exists, so that step is skipped (B8). */
  skipSnapshot: boolean;
  /** True when a person chose "Stop without snapshot" (B5): no snapshot step at all. */
  withoutSnapshot: boolean;
  cancelledAt: number | null;
  /**
   * Why it was called off before it ran, when a person's change did it (a
   * waiting budget rule whose job was protected). Shown as the action's error.
   */
  cancelReason: string | null;
  /**
   * When one of its machines was protected while it ran but before it acted
   * (during the snapshot): the action is cancelled at that moment (contract
   * section 9). A protection during the re-check is caught by the re-check.
   */
  protectedAt: number | null;
  /** When each undo was asked for. A later one is a retry after a failed restart. */
  undoRequests: number[];
  /**
   * The current attempt's re-check result, kept once its moment has passed
   * so later changes cannot rewrite history.
   */
  recheckResult: RecheckOutcome | null;
  /** Names of the timed effects already written (log rows, stopped machines), per attempt. */
  applied: Set<string>;
};

/** A budget and the figures behind its spend. */
export type BudgetRecord = {
  /** The settings. Spend, burn rate, forecast and daily spend are worked out by the views. */
  budget: Pick<
    Budget,
    | "id"
    | "scope"
    | "limit"
    | "period"
    | "warnAtPercent"
    | "proposePauseAtPercent"
    | "hardStopEnabled"
    | "periodStart"
    | "periodDays"
  >;
  /** Spend of each finished day of the period, in cents. */
  pastDaysCents: number[];
  /** Spend of today up to the scenario's start, in cents. */
  todayAtStartCents: number;
  /** Spend per resource up to the scenario's start, in cents. Their sum is the spend to date. */
  ledgerCents: Record<string, number>;
  /**
   * Money saved this period up to the scenario's start, in cents, one entry
   * per week of the period so far (days 1–7, 8–14, …). Stops completed
   * after the start add to them as they save.
   */
  savedByWeekCents: number[];
  /** Money saved in the whole previous period, in cents, or null when there was none. */
  savedPreviousPeriodCents: number | null;
};

/** Guardian's own settings (contract section 8), with when it was last resumed. */
export type SettingsRecord = {
  paused: boolean;
  pausedBy: string | null;
  pausedAt: number | null;
  /** When Guardian was last resumed; findings held while paused are created then. */
  resumedAt: number | null;
  idleRule: IdleRule;
  /** When Guardian was switched on for this project, and by whom (null: by the platform). */
  switchedOnAt: number;
  switchedOnBy: string | null;
};

/** A finding the agent will make at a moment, unless Guardian is paused then. */
export type UpcomingFinding = {
  at: number;
  insight: InsightRecord;
  action: ActionRecord | null;
  /** Log rows written when it is made, stamped with that moment. */
  events: SeedEvent<Omit<ActivityEvent, "id" | "timestamp">>[];
};

/** A log row as a scenario writes it: the second line and the amount may be left out. */
export type SeedEvent<T extends Partial<ActivityEvent> = ActivityEvent> = Omit<
  T,
  "detail" | "amount"
> &
  Partial<Pick<ActivityEvent, "detail" | "amount">>;

/** Everything the mock backend knows. */
export type MockState = {
  scenarioId: string;
  /** The scenario's starting moment (DEMO_START). Spend accrues from here. */
  startedAt: number;
  /** The person using the app. Approvals are made in their name. */
  currentUser: string;
  instances: Map<string, InstanceRecord>;
  insights: Map<string, InsightRecord>;
  actions: Map<string, ActionRecord>;
  budgets: Map<string, BudgetRecord>;
  /** Oldest first. */
  activity: ActivityEvent[];
  autonomy: Map<ActionType, AutonomySetting>;
  settings: SettingsRecord;
  /** Findings still to come, oldest first. */
  upcoming: UpcomingFinding[];
  /** How long each request waits, in milliseconds. */
  latencyMs: number;
  /** When true, every read fails with a network error (edge case D3). */
  failReads: boolean;
  /**
   * When the newest measurements arrived, if the feed has stalled (edge case
   * A12). null while measurements arrive live: then they are as new as now.
   */
  dataUpdatedAt: number | null;
  /** Counter for new log row ids. */
  nextEventNumber: number;
  /** Counter for the ids of actions Guardian proposes during the demo. */
  nextActionNumber: number;
};
