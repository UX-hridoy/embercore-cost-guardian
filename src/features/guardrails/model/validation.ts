/**
 * Checks the Guardrails page's three typed budget fields with Zod (04.1's
 * annotation): the limit is whole dollars above $0; both thresholds are
 * whole percentages; the pause point is at most 100%; the warning stays
 * below the pause point. The data layer checks the same rules again before
 * it saves (`updateBudget`).
 *
 * Each field gets at most one message, worded as 04.2 draws it ("Must be
 * below 95%."), shown in red under its field.
 */
import { z } from "zod";

import { formatPercent, formatWholeMoney } from "../../shared/format";
import type { GuardrailsDraft } from "./draft";

/** The largest limit the data layer accepts. */
const MAX_LIMIT = 100_000_000;

/** The three typed fields. */
export type BudgetField = "limit" | "warn" | "pause";

/** What the typed fields mean, once they are valid. `limit` is null when no budget is set. */
export type BudgetValues = { limit: number | null; warn: number; pause: number };

export type BudgetCheck = {
  /** One message per field that cannot be used. */
  errors: Partial<Record<BudgetField, string>>;
  /** The values, when every field is valid. */
  values: BudgetValues | null;
};

/** "$14,000", "14000" or "14,000": whole dollars. Dollar signs, commas and spaces are ignored. */
const limitSchema = z
  .string()
  .transform((text) => text.replace(/[$,\s]/g, ""))
  .refine((text) => /^\d+$/.test(text), "Enter whole dollars, like $10,000.")
  .transform(Number)
  .refine((amount) => amount > 0, "Must be more than $0.")
  .refine((amount) => amount <= MAX_LIMIT, `Must be ${formatWholeMoney(MAX_LIMIT)} or less.`);

/** "80%", "80" or "80 %": a whole number of percent. */
const wholePercentSchema = z
  .string()
  .transform((text) => text.replace(/[%\s]/g, ""))
  .refine((text) => /^\d+$/.test(text), "Enter a whole percentage, like 80%.")
  .transform(Number);

/** A whole percentage from 1 to 100. */
const percentSchema = wholePercentSchema
  .refine((value) => value > 0, "Must be more than 0%.")
  .refine((value) => value <= 100, "Must be 100% or less.");

/** Reads one field: its value, or the first reason it cannot be used. */
function read<T>(
  schema: z.ZodType<T, string>,
  text: string,
): { ok: true; value: T } | { ok: false; error: string } {
  const parsed = schema.safeParse(text);
  return parsed.success
    ? { ok: true, value: parsed.data }
    : { ok: false, error: parsed.error.issues[0]?.message ?? "Check this value." };
}

/**
 * Checks the typed budget fields of a draft. With no budget set, an empty
 * limit is allowed as long as the thresholds keep their saved values
 * (`thresholdsChanged`); changing them needs a limit first (edge case C1).
 */
export function checkBudgetFields(
  draft: Pick<GuardrailsDraft, "limit" | "warn" | "pause">,
  options: { hasBudget: boolean; thresholdsChanged: boolean },
): BudgetCheck {
  const errors: BudgetCheck["errors"] = {};

  let limit: number | null = null;
  if (draft.limit.trim() === "") {
    if (options.hasBudget) errors.limit = "Enter a monthly limit.";
    else if (options.thresholdsChanged) errors.limit = "Set a monthly limit first.";
  } else {
    const parsed = read(limitSchema, draft.limit);
    if (parsed.ok) limit = parsed.value;
    else errors.limit = parsed.error;
  }

  const pause = read(percentSchema, draft.pause);
  if (!pause.ok) errors.pause = pause.error;

  // The warning's own rule comes first, as 04.2 shows it: "120%" reads "Must be below 95%."
  const whole = read(wholePercentSchema, draft.warn);
  const warn = read(percentSchema, draft.warn);
  if (whole.ok && pause.ok && whole.value >= pause.value) {
    errors.warn = `Must be below ${formatPercent(pause.value)}.`;
  } else if (!warn.ok) errors.warn = warn.error;

  const valid = Object.keys(errors).length === 0 && warn.ok && pause.ok;
  return { errors, values: valid ? { limit, warn: warn.value, pause: pause.value } : null };
}
