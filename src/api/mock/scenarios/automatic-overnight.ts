/**
 * Scenario "automatic-overnight" (edge case D5; screen 02.8). Sam switched
 * "Stop idle GPUs" to Automatic on 12 Nov. training-cluster-2's job ended
 * on Monday at 01:10; after 2 hours of agreeing signals Guardian was sure,
 * and at 03:12 it stopped the cluster on its own: re-check, snapshot, stop,
 * confirm, 2 min 51 s. The undo window closed at 03:25. At 08:04 the
 * finding is done, the log has every step, and spend reflects the stop.
 */
import type { MockState } from "../state";
import { CURRENT_USER } from "./build";
import { DEFAULT_PLAN } from "../agent";
import { MONDAY_FIGURES, buildMondayMorning } from "./monday-morning";
import { HERO_FIGURES } from "./monday-hero";
import { NOW } from "./timeline";

const SECOND = 1000;
const HOUR = 3_600_000;
const iso = (time: number) => new Date(time).toISOString();

/** The job ended at 01:10; Guardian acted at 03:12. */
const JOB_ENDED = Date.UTC(2025, 10, 24, 1, 10);
export const ACTED_AT = Date.UTC(2025, 10, 24, 3, 12);
/** The steps of screen 02.8: 2 min 51 s in all. */
const PLAN = { ...DEFAULT_PLAN, stepSeconds: [4, 116, 47, 4] as const };
const STOPPED_AT = ACTED_AT + (4 + 116 + 47) * SECOND;
/** training-cluster-2 costs $8.97 an hour. */
const HOURLY = 8.97;
const cents = (dollars: number) => Math.round(dollars * 100);

/** Builds the automatic-overnight state. */
export function buildAutomaticOvernight(): MockState {
  const hoursStopped = (NOW - STOPPED_AT) / HOUR;
  const notBilledCents = cents(HOURLY * hoursStopped);
  const state = buildMondayMorning({
    scenarioId: "automatic-overnight",
    hero: {
      plan: PLAN,
      jobEndedAt: JOB_ENDED,
      confidenceReason: "All 5 signals agree for 2 hours",
      costAtStart: Math.round(HOURLY * ((STOPPED_AT - JOB_ENDED) / HOUR) * 100) / 100,
    },
    budget: {
      ledgerCents: { clu_02: MONDAY_FIGURES.ledgerCents.clu_02 - notBilledCents },
      todayCents: MONDAY_FIGURES.todayCents - notBilledCents,
      // The overnight stop's saving so far belongs to this week, the fourth.
      savedByWeekCents: MONDAY_FIGURES.savedByWeekCents.map((weekCents, index, weeks) =>
        index === weeks.length - 1
          ? weekCents + cents((HERO_FIGURES.savingsPerDay * hoursStopped) / 24)
          : weekCents,
      ),
    },
  });

  // Guardian acted under the automatic rule: approved by nobody.
  const action = state.actions.get("act_55");
  if (!action) throw new Error("The hero action is missing.");
  action.approvedAt = ACTED_AT;
  action.attemptStartedAt = ACTED_AT;
  action.approvedBy = null;
  for (const id of action.instanceIds) {
    const machine = state.instances.get(id);
    const open = machine?.running.find((interval) => interval.to === null);
    if (open) open.to = STOPPED_AT;
  }
  action.applied.add("stopped-1");
  const autonomy = state.autonomy.get("snapshot-and-stop");
  if (autonomy) state.autonomy.set("snapshot-and-stop", { ...autonomy, level: "automatic" });

  // No one was asked, so there is no proposal row; Guardian's own approval is logged instead.
  state.activity = state.activity.filter((event) => event.kind !== "action-proposed");
  const refs = { insightId: "ins_19c", actionId: "act_55", resourceIds: action.instanceIds };
  state.activity.push(
    {
      id: "evt_240",
      timestamp: iso(Date.UTC(2025, 10, 12, 10, 30)),
      actor: CURRENT_USER,
      kind: "setting-changed",
      message: "Sam switched “Stop idle GPUs” to Automatic",
      detail: null,
      amount: null,
      refs: { insightId: null, actionId: null, resourceIds: [] },
    },
    {
      id: "evt_241",
      timestamp: iso(ACTED_AT),
      actor: "guardian",
      kind: "action-approved",
      message: "Guardian acted under your rule: snapshot & stop 3 H100s",
      detail: null,
      amount: null,
      refs,
    },
  );
  state.activity.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  return state;
}
