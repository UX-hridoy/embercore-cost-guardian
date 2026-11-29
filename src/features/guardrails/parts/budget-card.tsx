import { Wallet } from "lucide-react";

import { Callout } from "@/components/guardian/callout/callout";
import { Metric } from "@/components/guardian/metric/metric";
import { SettingRow } from "@/components/guardian/setting-row/setting-row";
import { ThresholdTrack } from "@/components/guardian/threshold-track/threshold-track";

import type { BudgetCardView } from "../model/budget-card";
import type { GuardrailsForm } from "../use-guardrails-form";
import { SettingsCard } from "./settings-card";

type BudgetCardProps = {
  view: BudgetCardView;
  form: GuardrailsForm;
  /** Called when the person switches hard stop on: the confirmation (06.1) comes first. */
  onHardStopOn: () => void;
};

/** The typed fields share these: no autocomplete, a keyboard for numbers on phones. */
const FIELD = { autoComplete: "off", inputMode: "decimal", spellCheck: false } as const;

/**
 * The Budget card (Figma 04.1): the saved budget on the left (Spent,
 * Limit, Used, the Threshold Track and the forecast) and its four rules on
 * the right, which edit the draft. An invalid value shows its message in
 * red under its field (04.2).
 */
export function BudgetCard({ view, form, onHardStopOn }: BudgetCardProps) {
  const { draft, check } = form;
  return (
    <SettingsCard icon={Wallet} title="Budget" meta={view.meta} body="split">
      <div className="flex min-w-0 flex-1 flex-col gap-6 pt-1">
        <dl className="flex gap-6">
          {view.metrics.map((metric) => (
            <Metric
              key={metric.label}
              as="div"
              label={metric.label}
              value={metric.value}
              className="w-35"
            />
          ))}
        </dl>
        {view.track ? <ThresholdTrack {...view.track} /> : null}
        <Callout
          tone="info"
          label={view.forecast.label}
          message={view.forecast.message}
          className="w-full"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <SettingRow
          control="input"
          title="Monthly limit"
          description="Applies to everything in this project."
          value={draft.limit}
          placeholder="$10,000"
          onValueChange={(value) => form.set("limit", value)}
          error={check.errors.limit}
          inputProps={{ ...FIELD, name: "limit" }}
        />
        <SettingRow
          control="input"
          title="Warn me"
          description="Guardian sends an alert."
          value={draft.warn}
          onValueChange={(value) => form.set("warn", value)}
          error={check.errors.warn}
          inputProps={{ ...FIELD, name: "warn" }}
        />
        <SettingRow
          control="input"
          title="Propose a pause"
          description="Guardian asks before it stops a job."
          value={draft.pause}
          onValueChange={(value) => form.set("pause", value)}
          error={check.errors.pause}
          inputProps={{ ...FIELD, name: "pause" }}
        />
        <SettingRow
          control="switch"
          title="Hard stop at 100%"
          description="Stops unprotected jobs without asking."
          checked={draft.hardStop}
          onCheckedChange={(on) => (on ? onHardStopOn() : form.set("hardStop", false))}
          /* Figma draws the line under this last row too, closing the list above the card's edge. */
          className="last:border-b"
        />
      </div>
    </SettingsCard>
  );
}
