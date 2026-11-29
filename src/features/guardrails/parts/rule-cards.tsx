import { Gauge, ShieldCheck } from "lucide-react";

import type { AutonomyLevel, IdleRule } from "@/api";
import { SettingRow } from "@/components/guardian/setting-row/setting-row";

import { AUTONOMY_ROWS, IDLE_RULE_ROWS, levelOptions } from "../model/options";
import type { GuardrailsForm } from "../use-guardrails-form";
import { SettingsCard } from "./settings-card";

/**
 * "What Guardian may do" (Figma 04.1): a three-way choice per action type.
 * "Delete idle storage" can only be Suggest; the other two are disabled
 * and its description says why. Each choice is a radio group named by its
 * row's title, moved with the arrow keys.
 */
export function AutonomyCard({ form }: { form: GuardrailsForm }) {
  return (
    <SettingsCard
      icon={ShieldCheck}
      title="What Guardian may do"
      meta="Per action"
      className="min-w-0 flex-1 self-stretch"
    >
      {form.draft.autonomy.map(({ actionType, level }) => (
        <SettingRow
          key={actionType}
          control="choice"
          title={AUTONOMY_ROWS[actionType].title}
          description={AUTONOMY_ROWS[actionType].description}
          value={level}
          options={levelOptions(actionType)}
          onValueChange={(next) => form.setAutonomy(actionType, next as AutonomyLevel)}
        />
      ))}
    </SettingsCard>
  );
}

/**
 * "When something counts as idle" (Figma 04.1): the three selects of
 * contract section 8a, then "Pause Guardian" (edge case D4). While paused,
 * the description says who paused it and when.
 */
export function IdleRuleCard({
  form,
  pausedNote,
}: {
  form: GuardrailsForm;
  /** "Paused by Sam at 07:14. No new findings until you resume.", or null while running. */
  pausedNote: string | null;
}) {
  const keys = Object.keys(IDLE_RULE_ROWS) as (keyof IdleRule)[];
  return (
    <SettingsCard
      icon={Gauge}
      title="When something counts as idle"
      meta="Starting values"
      className="min-w-0 flex-1 self-stretch"
    >
      {keys.map((key) => (
        <SettingRow
          key={key}
          control="select"
          title={IDLE_RULE_ROWS[key].title}
          description={IDLE_RULE_ROWS[key].description}
          value={String(form.draft.idleRule[key])}
          options={IDLE_RULE_ROWS[key].options}
          onValueChange={(value) => form.setIdleRule(key, Number(value))}
        />
      ))}
      <SettingRow
        control="switch"
        title="Pause Guardian"
        description={pausedNote ?? "No new findings until you resume."}
        checked={form.draft.paused}
        onCheckedChange={(paused) => form.set("paused", paused)}
      />
    </SettingsCard>
  );
}
