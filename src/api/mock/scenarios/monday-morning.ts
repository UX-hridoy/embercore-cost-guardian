/**
 * Scenario "monday-morning", the hero (data contract, scenario 1; screen
 * 01.1). Sam opens the dashboard on Monday at 08:04:
 *
 * - training-cluster-2 (3 × H100) finished its job on Sunday at 08:10 and
 *   has been idle since: a high-confidence finding with a Snapshot & stop.
 * - The $10,000 budget is 82% spent and runs out around Wednesday 16:30.
 * - eval-runner uses little GPU but its network is busy, and someone used
 *   it 12 minutes ago: a low-confidence finding Guardian only watches.
 * - prod-inference is protected, and so is staging-inference, stopped (04.1).
 * - The budget finding proposes a pause rule: stop finetune-llama-70b
 *   gracefully when spend reaches $9,500 (screen 03.1).
 * - 14 findings are done this month (screen 01.9), 17 in all.
 *
 * Every figure reproduces the build log's table ("One consistent set of
 * mock numbers" in design/figma-component-plan.md). The other scenarios
 * are variants made with `MondayOptions`.
 */
import { hourlyCost, isRunningAt } from "../billing";
import { forecastRow, noticedRow, proposedRow } from "../log-rows";
import type { ActionRecord, InsightRecord, InstanceRecord, MockState, SeedEvent } from "../state";
import { budgetFinding, proposeBudgetStop, type BudgetFindingSpec } from "./budget-finding";
import { createState, monthlyBudget, type ScenarioParts } from "./build";
import { fiveSignals, idleFinding } from "./findings";
import { buildDoneFindings } from "./done-findings";
import { EXTRA_RESOURCES } from "./fleet-extra";
import {
  IDLE,
  PREPARING_DATA,
  TRAINING,
  buildMachines,
  buildResource,
  type ResourcePlan,
} from "./fleet";
import { buildHero, type HeroOptions } from "./monday-hero";
import { EVAL_RUNNER_ACTIVE, NOW, minutesAgo } from "./timeline";

/** Bar heights of the Figma Spend Chart "Over pace", days 1 to 23: the shape of the month. */
export const OVER_PACE_SHAPE = [
  72, 82, 66, 60, 78, 88, 76, 80, 94, 86, 70, 84, 102, 96, 90, 106, 110, 98, 94, 114, 120, 126, 132,
];

/** The build log's figures, in cents. */
export const MONDAY_FIGURES = {
  limit: 10_000,
  spentCents: 824_000,
  todayCents: 25_168,
  savedThisPeriodCents: 124_000,
  /** The "This month" card of screen 05.1: W1 $180, W2 $310, W3 $290, W4 $460. */
  savedByWeekCents: [18_000, 31_000, 29_000, 46_000],
  /** Saved in October: $1,050.85, so November's $1,240 reads "+18% vs October". */
  savedPreviousPeriodCents: 105_085,
  ledgerCents: {
    clu_02: 304_917, // training-cluster-2
    clu_01: 266_593, // prod-inference
    clu_03: 165_679, // finetune-llama-70b
    inst_e5a1: 86_811, // eval-runner
  },
  hourlyCents: 3120,
} as const;

/** The plans of the three resources besides the hero on Monday morning. */
export const MONDAY_RESOURCES: Record<
  "finetuneLlama" | "prodInference" | "evalRunner",
  ResourcePlan
> = {
  finetuneLlama: {
    behavior: { ...TRAINING, gpu: 92, vramGb: 128, cpu: 64, networkMBps: 35, powerWatts: 690 },
    lastActivityAt: minutesAgo(25),
  },
  prodInference: {
    behavior: { gpu: 71, vramGb: 30, cpu: 40, networkMBps: 22, powerWatts: 250, processes: [] },
    lastActivityAt: minutesAgo(1),
  },
  evalRunner: {
    behavior: PREPARING_DATA,
    lastActivityAt: EVAL_RUNNER_ACTIVE,
  },
};

/** What the variants of Monday morning change. */
export type MondayOptions = {
  scenarioId?: string;
  /** The idle cluster's variant; null when its job is still running (no hero finding). */
  hero?: HeroOptions | null;
  /** Changes to finetune-llama-70b, the budget's pause target. */
  finetune?: Partial<ResourcePlan>;
  /** null: no budget is set (edge case C1). */
  budget?: {
    limit?: number;
    /** Replaces or adds resources' spend so far, in cents. */
    ledgerCents?: Record<string, number>;
    /** Money saved per week of the period so far, in cents. */
    savedByWeekCents?: readonly number[];
    todayCents?: number;
  } | null;
  /** Replaces the budget finding; null leaves it out. */
  budgetFinding?: InsightRecord | null;
  /** Added to the scenario as they are. */
  extra?: Partial<
    Pick<ScenarioParts, "machines" | "insights" | "actions" | "activity" | "settings">
  >;
  /** The words of the budget finding's log row. Default: Monday's forecast. */
  budgetLogMessage?: string;
  latencyMs?: number;
  failReads?: boolean;
  /** When the newest measurements arrived, if the feed has stalled (edge case A12). */
  dataUpdatedAt?: number;
};

/** When spend passed an amount, at Monday's $31.20 an hour. */
export function spendPassedAt(spentCents: number, amountCents: number): number {
  return NOW - Math.round(((spentCents - amountCents) / MONDAY_FIGURES.hourlyCents) * 60) * 60_000;
}

/** Spend when Guardian made Monday's forecast, Sunday 23:10 (screen 05.1: "$7,962 of $10,000"). */
export const FORECAST_SPEND_CENTS = 796_232;

/** Monday's budget finding: the limit is reached around Wednesday afternoon. */
export function mondayBudgetFinding(overrides: Partial<BudgetFindingSpec> = {}): InsightRecord {
  return budgetFinding({
    id: "ins_20a",
    headline: "Budget runs out Wednesday",
    confidenceReason: "Based on 4 clusters at $31.20/hour",
    detectedAt: spendPassedAt(MONDAY_FIGURES.spentCents, FORECAST_SPEND_CENTS),
    ...overrides,
  });
}

/**
 * staging-inference, protected by Maya and stopped before November, so it
 * costs nothing this period (screen 04.1's "Protected resources").
 */
function stoppedStaging(): InstanceRecord[] {
  const startedAt = "2025-10-20T09:00:00.000Z";
  return buildMachines(EXTRA_RESOURCES.stagingInference, {
    behavior: IDLE,
    lastActivityAt: Date.UTC(2025, 9, 31, 17),
    facts: { startedAt },
    running: [{ from: Date.parse(startedAt), to: Date.UTC(2025, 9, 31, 18) }],
  });
}

/** eval-runner: busy CPU and network, used 12 minutes ago. Low confidence, so only watched. */
function evalRunnerFinding(machines: InstanceRecord[]) {
  return idleFinding({
    id: "ins_31e",
    machines,
    headline: "Low GPU use, but the network is busy",
    confidenceReason: "GPU is quiet, but CPU and network are busy.",
    evidence: fiveSignals({
      from: minutesAgo(48 * 60),
      to: NOW,
      gpu: 6,
      vramGb: 62,
      vramFlat: false,
      cpu: 74,
      networkMBps: 38,
      lastActivityAt: EVAL_RUNNER_ACTIVE,
    }),
    costAtStart: 0,
    savingsPerDay: 0,
    idleSince: null,
    detectedAt: minutesAgo(40),
  });
}

/** The facts the seeded log rows are written from. */
type MondayLog = {
  hero: { record: InsightRecord; machines: InstanceRecord[]; proposed: boolean } | null;
  budget: { record: InsightRecord; message: string; spent: number; limit: number } | null;
};

/**
 * The seeded log rows of the open findings, in the words of screen 05.1:
 * the hero noticed when its job ended and proposed when Guardian was sure,
 * and the budget forecast.
 */
function mondayActivity({ hero, budget }: MondayLog): SeedEvent[] {
  const events: SeedEvent[] = [];
  if (budget) {
    const { insight } = budget.record;
    events.push({
      ...forecastRow(
        budget.message,
        { project: "llm-research", spent: budget.spent, limit: budget.limit },
        { insightId: insight.id, actionId: null, resourceIds: insight.resourceIds },
      ),
      id: "evt_201",
      timestamp: insight.detectedAt,
    });
  }
  if (!hero) return events;
  const { insight, costAtStart } = hero.record;
  const refs = { insightId: insight.id, actionId: null, resourceIds: insight.resourceIds };
  if (insight.idleSince) {
    events.push({
      ...noticedRow(hero.machines, refs),
      id: "evt_199",
      timestamp: insight.idleSince,
    });
  }
  if (hero.proposed && insight.idleSince) {
    const idleFor = Date.parse(insight.detectedAt) - Date.parse(insight.idleSince);
    const hourly = hero.machines.reduce((sum, machine) => sum + hourlyCost(machine), 0);
    events.push({
      ...proposedRow(
        hero.machines,
        {
          idleFor,
          confidence: insight.confidence ?? "high",
          wasted: Math.min(costAtStart, (hourly * idleFor) / 3_600_000),
        },
        { ...refs, actionId: insight.proposedActionId },
      ),
      id: "evt_200",
      timestamp: insight.detectedAt,
    });
  }
  return events;
}

/** Builds Monday morning, or a variant of it. */
export function buildMondayMorning(options: MondayOptions = {}): MockState {
  const hero = options.hero === null ? null : buildHero(options.hero);
  const training = hero
    ? hero.machines
    : buildResource("trainingCluster2", {
        behavior: TRAINING,
        lastActivityAt: minutesAgo(15),
        facts: { jobState: "running" },
      });
  const finetune = buildResource("finetuneLlama", {
    ...MONDAY_RESOURCES.finetuneLlama,
    ...options.finetune,
  });
  const prod = buildResource("prodInference", MONDAY_RESOURCES.prodInference);
  const evalRunner = buildResource("evalRunner", MONDAY_RESOURCES.evalRunner);
  const lowConfidence = evalRunnerFinding(evalRunner);
  const withBudget = options.budget !== null;
  const done = buildDoneFindings({ withBudget });

  // With no budget set, spend is still recorded; only the limit and thresholds are missing.
  const budgetOptions = options.budget ?? {};
  const budget = monthlyBudget({
    limit: withBudget ? (budgetOptions.limit ?? MONDAY_FIGURES.limit) : null,
    ledgerCents: { ...MONDAY_FIGURES.ledgerCents, ...budgetOptions.ledgerCents },
    todayCents: budgetOptions.todayCents ?? MONDAY_FIGURES.todayCents,
    dayWeights: OVER_PACE_SHAPE,
    savedByWeekCents: budgetOptions.savedByWeekCents ?? MONDAY_FIGURES.savedByWeekCents,
    savedPreviousPeriodCents: MONDAY_FIGURES.savedPreviousPeriodCents,
  });
  const budgetInsight = !withBudget
    ? null
    : options.budgetFinding === undefined
      ? mondayBudgetFinding()
      : options.budgetFinding;

  const insights: InsightRecord[] = [
    ...(hero ? [hero.insight] : []),
    lowConfidence.insight,
    ...(budgetInsight ? [budgetInsight] : []),
    ...done.insights,
  ];
  const actions: ActionRecord[] = [...(hero?.action ? [hero.action] : []), ...done.actions];
  const extra: NonNullable<MondayOptions["extra"]> = options.extra ?? {};

  const machines = [
    ...training,
    ...finetune,
    ...prod,
    ...stoppedStaging(),
    ...evalRunner,
    ...done.machines,
    ...(extra.machines ?? []),
  ];
  const hourlyCents = Math.round(
    machines
      .filter((machine) => isRunningAt(machine, NOW))
      .reduce((sum, machine) => sum + hourlyCost(machine), 0) * 100,
  );
  const spentCents = Object.values(budget.ledgerCents).reduce((sum, cents) => sum + cents, 0);
  const forecast =
    budgetInsight && budget.budget.limit !== null
      ? {
          record: budgetInsight,
          message: options.budgetLogMessage ?? "Forecast: budget runs out Wednesday afternoon",
          spent:
            (spentCents -
              ((NOW - Date.parse(budgetInsight.insight.detectedAt)) / 3_600_000) * hourlyCents) /
            100,
          limit: budget.budget.limit,
        }
      : null;

  const state = createState({
    scenarioId: options.scenarioId ?? "monday-morning",
    machines,
    budget,
    insights: [...insights, ...(extra.insights ?? [])],
    actions: [...actions, ...(extra.actions ?? [])],
    activity: [
      ...mondayActivity({
        hero: hero
          ? { record: hero.insight, machines: hero.machines, proposed: !!hero.action }
          : null,
        budget: forecast,
      }),
      ...done.activity,
      ...(extra.activity ?? []),
    ],
    settings: extra.settings,
    latencyMs: options.latencyMs,
    failReads: options.failReads,
    dataUpdatedAt: options.dataUpdatedAt,
  });

  // The budget finding proposes its pause rule at the pause point (screen 03.1).
  const { limit, proposePauseAtPercent } = budget.budget;
  if (
    budgetInsight?.insight.status === "open" &&
    limit !== null &&
    proposePauseAtPercent !== null
  ) {
    proposeBudgetStop(state, {
      insightId: budgetInsight.insight.id,
      actionId: "act_57",
      triggerSpend: (limit * proposePauseAtPercent) / 100,
    });
  }
  return state;
}
