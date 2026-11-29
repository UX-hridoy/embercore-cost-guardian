/**
 * Helpers that assemble a scenario's state: the state itself, a monthly
 * budget, and the spend of added machines. Findings are made in `findings.ts`.
 */
import type { ActionType, AutonomySetting } from "../../schemas";
import { billedBetween, distributeCents } from "../billing";
import type {
  ActionRecord,
  BudgetRecord,
  InsightRecord,
  InstanceRecord,
  MockState,
  SeedEvent,
  SettingsRecord,
  UpcomingFinding,
} from "../state";
import { NOW, PERIOD_START } from "./timeline";

const iso = (time: number) => new Date(time).toISOString();

/** The person using the demo. Approvals are made in their name. */
export const CURRENT_USER = "sam@acme.ai";

/** Default wait per request, so loading states are real. */
export const DEFAULT_LATENCY_MS = 300;

/**
 * The autonomy settings of agent-behavior.md, section 2, as the four rows
 * of screen 04.1 show them. Hard stop is not a row: it is the budget's
 * `hardStopEnabled` switch.
 */
function defaultAutonomy(): Map<ActionType, AutonomySetting> {
  const conditions = { highConfidenceOnly: true, neverProtected: true } as const;
  const settings: AutonomySetting[] = [
    { actionType: "snapshot-and-stop", level: "ask-first", conditions, approvalCount: 5 },
    { actionType: "graceful-stop-job", level: "ask-first", conditions, approvalCount: 0 },
    { actionType: "delete-storage", level: "suggest-only", conditions, approvalCount: 0 },
    { actionType: "notify", level: "automatic", conditions, approvalCount: 0 },
  ];
  return new Map(settings.map((setting) => [setting.actionType, setting]));
}

/** Guardian running, with the idle rule screen 04.1 shows. */
export const DEFAULT_SETTINGS: SettingsRecord = {
  paused: false,
  pausedBy: null,
  pausedAt: null,
  resumedAt: null,
  idleRule: { idleForHours: 2, muteDays: 7, staleAfterMinutes: 10 },
  // Switched on long before November, so it has a previous period (October) to compare with.
  switchedOnAt: Date.UTC(2025, 8, 1, 9, 0),
  switchedOnBy: CURRENT_USER,
};

/** Everything a scenario provides. */
export type ScenarioParts = {
  scenarioId: string;
  machines: InstanceRecord[];
  budget?: BudgetRecord;
  insights?: InsightRecord[];
  actions?: ActionRecord[];
  activity?: SeedEvent[];
  latencyMs?: number;
  failReads?: boolean;
  /** When the newest measurements arrived, if the feed has stalled. Left out: live. */
  dataUpdatedAt?: number | null;
  settings?: Partial<SettingsRecord>;
  upcoming?: UpcomingFinding[];
};

/** Assembles a full state. */
export function createState(parts: ScenarioParts): MockState {
  const activity = (parts.activity ?? [])
    .map((event) => ({ detail: null, amount: null, ...event }))
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  return {
    scenarioId: parts.scenarioId,
    startedAt: NOW,
    currentUser: CURRENT_USER,
    instances: new Map(parts.machines.map((record) => [record.instance.id, record])),
    insights: new Map((parts.insights ?? []).map((record) => [record.insight.id, record])),
    actions: new Map((parts.actions ?? []).map((record) => [record.action.id, record])),
    budgets: new Map(parts.budget ? [[parts.budget.budget.scope, parts.budget]] : []),
    activity,
    autonomy: defaultAutonomy(),
    settings: { ...DEFAULT_SETTINGS, ...parts.settings },
    upcoming: parts.upcoming ?? [],
    latencyMs: parts.latencyMs ?? DEFAULT_LATENCY_MS,
    failReads: parts.failReads ?? false,
    dataUpdatedAt: parts.dataUpdatedAt ?? null,
    nextEventNumber: 300 + activity.length,
    nextActionNumber: 600,
  };
}

/**
 * A monthly budget of project llm-research, with its spend shaped by
 * `dayWeights`. A `limit` of null is "no budget set" (edge case C1): spend
 * is still recorded, with no thresholds.
 */
export function monthlyBudget(options: {
  limit: number | null;
  /** Spend per resource up to now, in cents. Their sum is the spend to date. */
  ledgerCents: Record<string, number>;
  /** Today's spend up to now, in cents. */
  todayCents: number;
  /** One weight per finished day (the designed bar heights). */
  dayWeights: readonly number[];
  /** Money saved this period up to now, per week of the period so far, in cents. */
  savedByWeekCents: readonly number[];
  /** Money saved in the previous period (October), in cents; null when there was none. */
  savedPreviousPeriodCents: number | null;
}): BudgetRecord {
  const totalCents = Object.values(options.ledgerCents).reduce((sum, cents) => sum + cents, 0);
  return {
    budget: {
      id: "bud_01",
      scope: "project:llm-research",
      limit: options.limit,
      period: "monthly",
      warnAtPercent: options.limit === null ? null : 80,
      proposePauseAtPercent: options.limit === null ? null : 95,
      hardStopEnabled: false,
      periodStart: iso(PERIOD_START),
      periodDays: 30,
    },
    pastDaysCents: distributeCents(totalCents - options.todayCents, options.dayWeights),
    todayAtStartCents: options.todayCents,
    ledgerCents: options.ledgerCents,
    savedByWeekCents: [...options.savedByWeekCents],
    savedPreviousPeriodCents: options.savedPreviousPeriodCents,
  };
}

/**
 * What some machines were billed this period up to now, per resource
 * (cluster, or single machine), and today: for machines a variant adds to
 * Monday, so its budget stays consistent with its own fleet.
 */
export function spendOf(machines: readonly InstanceRecord[]): {
  ledgerCents: Record<string, number>;
  todayCents: number;
} {
  const midnight = NOW - (NOW % 86_400_000);
  const ledger: Record<string, number> = {};
  for (const machine of machines) {
    const id = machine.instance.clusterId ?? machine.instance.id;
    ledger[id] = (ledger[id] ?? 0) + billedBetween(machine, PERIOD_START, NOW);
  }
  const today = machines.reduce((sum, machine) => sum + billedBetween(machine, midnight, NOW), 0);
  return {
    ledgerCents: Object.fromEntries(
      Object.entries(ledger).map(([id, dollars]) => [id, Math.round(dollars * 100)]),
    ),
    todayCents: Math.round(today * 100),
  };
}
