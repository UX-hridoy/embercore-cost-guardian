/**
 * The Guardrails page's draft (Figma 04.1 to 04.3): every value a person
 * can change on the page, kept apart from what is saved until "Save
 * changes". The draft starts as a copy of the saved values; the
 * differences between the two are the "unsaved changes" of 04.2.
 *
 * The three budget fields hold the text as typed ("$14,000", "80%"), so a
 * half-typed value is never lost; `validation.ts` reads them.
 */
import type { ActionType, AutonomyLevel, Budget, GuardianSettings, IdleRule } from "@/api";

import { formatPercent, formatWholeMoney } from "../../shared/format";

export type GuardrailsDraft = {
  /** "Monthly limit", as typed: "$10,000". Empty when no budget is set. */
  limit: string;
  /** "Warn me", as typed: "80%". */
  warn: string;
  /** "Propose a pause", as typed: "95%". */
  pause: string;
  /** "Hard stop at 100%". */
  hardStop: boolean;
  /** "Pause Guardian". */
  paused: boolean;
  /** "When something counts as idle". */
  idleRule: IdleRule;
  /** "What Guardian may do", one level per action type, in 04.1's order. */
  autonomy: { actionType: ActionType; level: AutonomyLevel }[];
  /** "Protected resources": cluster ids, or instance ids of single machines. */
  protectedIds: string[];
};

/** The thresholds a new budget starts with: the values 04.1 draws (contract section 8a). */
export const DEFAULT_WARN = 80;
export const DEFAULT_PAUSE = 95;

/** The draft that equals what is saved: the page's starting point and what Discard restores. */
export function draftFromSaved(budget: Budget, settings: GuardianSettings): GuardrailsDraft {
  return {
    limit: budget.limit === null ? "" : formatWholeMoney(budget.limit),
    warn: formatPercent(budget.warnAtPercent ?? DEFAULT_WARN),
    pause: formatPercent(budget.proposePauseAtPercent ?? DEFAULT_PAUSE),
    hardStop: budget.hardStopEnabled,
    paused: settings.paused,
    idleRule: { ...settings.idleRule },
    autonomy: settings.autonomy.map(({ actionType, level }) => ({ actionType, level })),
    protectedIds: [...settings.protectedResourceIds],
  };
}
