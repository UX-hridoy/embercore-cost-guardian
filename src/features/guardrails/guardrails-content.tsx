"use client";

import { StateMessage } from "@/components/guardian/state-message/state-message";

import { useReportBusy } from "../shell/busy-context";
import { GuardrailsSkeleton } from "./guardrails-skeleton";
import { GuardrailsView } from "./guardrails-view";
import { useGuardrailsData } from "./use-guardrails-data";

/** Chooses what the Guardrails page shows: loading, the error, or the form. */
export function GuardrailsContent() {
  const state = useGuardrailsData();
  useReportBusy(state.status === "pending");

  if (state.status === "pending") return <GuardrailsSkeleton />;
  if (state.status === "error") {
    // As on the dashboard (01.7): no saved value is shown that could be out of date.
    return (
      <div role="alert" className="flex flex-col items-center p-6 py-24">
        <StateMessage
          tone="danger"
          level={2}
          title="Couldn’t load your guardrails"
          detail="Nothing is shown, because the saved values could be out of date. Nothing was changed."
          action={{ label: "Try again", onClick: state.retry, loading: state.retrying }}
          className="w-120"
        />
      </div>
    );
  }
  return <GuardrailsView data={state.data} />;
}
