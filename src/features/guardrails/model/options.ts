/**
 * The fixed words of the Guardrails page (Figma 04.1): the rows of "What
 * Guardian may do", the three choices, and the options of the idle-rule
 * selects (contract section 8a).
 */
import {
  IDLE_FOR_HOURS_OPTIONS,
  MUTE_DAYS_OPTIONS,
  STALE_AFTER_MINUTES_OPTIONS,
  type ActionType,
  type AutonomyLevel,
  type IdleRule,
} from "@/api";

import { formatCount } from "../../shared/format";

/** One option of a select or a three-way choice, as Setting Row takes it. */
export type Option = { value: string; label: string; disabled?: boolean };

/** The words of each autonomy row, in 04.1's order. */
export const AUTONOMY_ROWS: Record<ActionType, { title: string; description: string }> = {
  "snapshot-and-stop": {
    title: "Stop idle GPUs",
    description: "Snapshot first. Undo for 10 minutes.",
  },
  "graceful-stop-job": {
    title: "Pause a job at the budget",
    description: "Resumes from its last checkpoint.",
  },
  "delete-storage": {
    title: "Delete idle storage",
    description: "Can’t be undone, so suggest only.",
  },
  notify: { title: "Send alerts", description: "Email and in the app." },
  "hard-stop": {
    title: "Hard stop at 100%",
    description: "Stops unprotected jobs without asking.",
  },
};

export const LEVEL_LABEL: Record<AutonomyLevel, string> = {
  "suggest-only": "Suggest",
  "ask-first": "Ask first",
  automatic: "Automatic",
};

const LEVELS: AutonomyLevel[] = ["suggest-only", "ask-first", "automatic"];

/**
 * The three choices of one autonomy row. Deleting storage can't be undone,
 * so only "Suggest" can be chosen there (agent-behavior.md, section 3).
 */
export function levelOptions(actionType: ActionType): Option[] {
  return LEVELS.map((level) => ({
    value: level,
    label: LEVEL_LABEL[level],
    disabled: actionType === "delete-storage" && level !== "suggest-only",
  }));
}

/** The words of each idle-rule select. */
export const IDLE_RULE_ROWS: Record<
  keyof IdleRule,
  { title: string; description: string; options: Option[] }
> = {
  idleForHours: {
    title: "Idle for at least",
    description: "All five signals must agree.",
    options: IDLE_FOR_HOURS_OPTIONS.map((hours) => ({
      value: String(hours),
      label: formatCount(hours, "hour"),
    })),
  },
  muteDays: {
    title: "After “actually busy”",
    description: "How long a dismissed resource stays muted.",
    options: MUTE_DAYS_OPTIONS.map((days) => ({
      value: String(days),
      label: `Mute ${formatCount(days, "day")}`,
    })),
  },
  staleAfterMinutes: {
    title: "Ignore data older than",
    description: "Guardian won’t act on stale data.",
    options: STALE_AFTER_MINUTES_OPTIONS.map((minutes) => ({
      value: String(minutes),
      label: formatCount(minutes, "minute"),
    })),
  },
};

/** The label of an idle-rule value: "2 hours", "Mute 7 days", "10 minutes". */
export function idleRuleLabel(key: keyof IdleRule, value: number): string {
  return IDLE_RULE_ROWS[key].options.find((option) => option.value === String(value))?.label ?? "";
}
