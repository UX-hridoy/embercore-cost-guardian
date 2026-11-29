/**
 * What differs between the draft and what is saved (Figma 04.2's "2
 * unsaved changes"), and the API calls that save those differences:
 * `updateBudget`, `updateGuardianSettings`, `updateAutonomy` and
 * `setProtected` (04.1's annotation). Only what changed is sent.
 */
import type {
  ActionType,
  AutonomyLevel,
  IdleRule,
  UpdateBudgetRequest,
  UpdateGuardianSettingsRequest,
} from "@/api";

import { formatPercent, formatWholeMoney } from "../../shared/format";
import type { GuardrailsDraft } from "./draft";
import { AUTONOMY_ROWS, IDLE_RULE_ROWS, idleRuleLabel, LEVEL_LABEL } from "./options";
import { checkBudgetFields, type BudgetValues } from "./validation";

/** One unsaved change, in words. */
export type Change = {
  /** Unique within the page: "limit", "autonomy:notify", "protect:clu_03". */
  key: string;
  /** What changed: "Monthly limit", "prod-inference". */
  label: string;
  /** Its new value: "$14,000", "Automatic", "Protected". */
  value: string;
  /** One sentence for the saved toast: "The monthly limit is now $14,000." */
  sentence: string;
};

/** The calls that save a draft, in the order they are made. */
export type SavePlan = {
  budget: UpdateBudgetRequest | null;
  settings: UpdateGuardianSettingsRequest | null;
  autonomy: { actionType: ActionType; level: AutonomyLevel }[];
  protection: { id: string; protect: boolean }[];
};

/** The budget fields' meaning, typed or saved: invalid text is never equal to anything. */
function budgetValues(draft: GuardrailsDraft, hasBudget: boolean): BudgetValues | null {
  return checkBudgetFields(draft, { hasBudget, thresholdsChanged: false }).values;
}

const onOff = (on: boolean) => (on ? "On" : "Off");

/**
 * Every unsaved change, in the order of the page. `names` turns a resource
 * id into its name for the protected-resources changes.
 */
export function listChanges(
  draft: GuardrailsDraft,
  saved: GuardrailsDraft,
  names: (id: string) => string,
): Change[] {
  const hasBudget = saved.limit !== "";
  const now = budgetValues(saved, hasBudget);
  const next = budgetValues(draft, hasBudget);
  const changes: Change[] = [];

  const typed = (
    key: "limit" | "warn" | "pause",
    label: string,
    value: (values: BudgetValues) => string,
  ) => {
    const changed =
      !next || !now ? draft[key].trim() !== saved[key].trim() : value(next) !== value(now);
    if (!changed) return;
    const shown = next ? value(next) : draft[key].trim();
    changes.push({ key, label, value: shown, sentence: `${label} is now ${shown}.` });
  };
  typed("limit", "Monthly limit", (values) =>
    values.limit === null ? "" : formatWholeMoney(values.limit),
  );
  typed("warn", "Warn me", (values) => formatPercent(values.warn));
  typed("pause", "Propose a pause", (values) => formatPercent(values.pause));
  const limitChange = changes.find((change) => change.key === "limit");
  if (limitChange) limitChange.sentence = `The monthly limit is now ${limitChange.value}.`;

  if (draft.hardStop !== saved.hardStop) {
    changes.push({
      key: "hardStop",
      label: "Hard stop at 100%",
      value: onOff(draft.hardStop),
      sentence: draft.hardStop ? "Hard stop is on." : "Hard stop is off.",
    });
  }

  for (const { actionType, level } of draft.autonomy) {
    const before = saved.autonomy.find((entry) => entry.actionType === actionType)?.level;
    if (before === level) continue;
    const { title } = AUTONOMY_ROWS[actionType];
    changes.push({
      key: `autonomy:${actionType}`,
      label: title,
      value: LEVEL_LABEL[level],
      sentence: `“${title}” is now ${LEVEL_LABEL[level]}.`,
    });
  }

  for (const key of Object.keys(IDLE_RULE_ROWS) as (keyof IdleRule)[]) {
    if (draft.idleRule[key] === saved.idleRule[key]) continue;
    const { title } = IDLE_RULE_ROWS[key];
    const value = idleRuleLabel(key, draft.idleRule[key]);
    changes.push({
      key: `idle:${key}`,
      label: title,
      value,
      sentence: `“${title}” is now ${value}.`,
    });
  }

  if (draft.paused !== saved.paused) {
    changes.push({
      key: "paused",
      label: "Pause Guardian",
      value: draft.paused ? "Paused" : "Running",
      sentence: draft.paused ? "Guardian is paused." : "Guardian is running again.",
    });
  }

  for (const id of saved.protectedIds.filter((id) => !draft.protectedIds.includes(id))) {
    changes.push({
      key: `protect:${id}`,
      label: names(id),
      value: "Not protected",
      sentence: `${names(id)} is no longer protected.`,
    });
  }
  for (const id of draft.protectedIds.filter((id) => !saved.protectedIds.includes(id))) {
    changes.push({
      key: `protect:${id}`,
      label: names(id),
      value: "Protected",
      sentence: `${names(id)} is protected.`,
    });
  }
  return changes;
}

/**
 * The calls that turn `saved` into `draft`. Call only with a valid draft.
 * A new budget (none was set) is sent with its thresholds, so it starts
 * with the values on screen.
 */
export function planSave(draft: GuardrailsDraft, saved: GuardrailsDraft): SavePlan {
  const hasBudget = saved.limit !== "";
  const now = budgetValues(saved, hasBudget);
  const next = budgetValues(draft, hasBudget);
  if (!next) throw new Error("planSave needs a valid draft.");

  const budget: UpdateBudgetRequest = {};
  if (next.limit !== null) {
    const creating = !hasBudget;
    if (creating || next.limit !== now?.limit) budget.limit = next.limit;
    if (creating || next.warn !== now?.warn) budget.warnAtPercent = next.warn;
    if (creating || next.pause !== now?.pause) budget.proposePauseAtPercent = next.pause;
  }
  if (draft.hardStop !== saved.hardStop) budget.hardStopEnabled = draft.hardStop;

  const settings: UpdateGuardianSettingsRequest = {};
  if (draft.paused !== saved.paused) settings.paused = draft.paused;
  const idleRule: Partial<IdleRule> = {};
  for (const key of Object.keys(draft.idleRule) as (keyof IdleRule)[]) {
    if (draft.idleRule[key] !== saved.idleRule[key]) {
      Object.assign(idleRule, { [key]: draft.idleRule[key] });
    }
  }
  if (Object.keys(idleRule).length) settings.idleRule = idleRule;

  return {
    budget: Object.keys(budget).length ? budget : null,
    settings: Object.keys(settings).length ? settings : null,
    autonomy: draft.autonomy.filter(
      ({ actionType, level }) =>
        saved.autonomy.find((entry) => entry.actionType === actionType)?.level !== level,
    ),
    protection: [
      ...saved.protectedIds
        .filter((id) => !draft.protectedIds.includes(id))
        .map((id) => ({ id, protect: false })),
      ...draft.protectedIds
        .filter((id) => !saved.protectedIds.includes(id))
        .map((id) => ({ id, protect: true })),
    ],
  };
}

/** The saved toast's line of detail (04.3): "The monthly limit is now $14,000." */
export function savedDetail(changes: readonly Change[]): string {
  const [first, ...rest] = changes;
  if (!first) return "Nothing changed.";
  if (!rest.length) return first.sentence;
  const more = rest.length === 1 ? "1 more change" : `${rest.length} more changes`;
  return `${first.sentence.replace(/\.$/, "")}, and ${more}.`;
}

/** The banner of 04.2: "2 unsaved changes. One needs fixing before you can save." */
export function unsavedMessage(count: number, invalid: number): string {
  const changes = count === 1 ? "1 unsaved change." : `${count} unsaved changes.`;
  if (invalid === 0) return changes;
  const fix =
    invalid === 1
      ? count === 1
        ? "It needs fixing before you can save."
        : "One needs fixing before you can save."
      : `${invalid} need fixing before you can save.`;
  return `${changes} ${fix}`;
}
