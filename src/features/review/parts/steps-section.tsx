import { Callout } from "@/components/guardian/callout/callout";
import { StepRow, Steps } from "@/components/guardian/step-row/step-row";

import type { NoteView } from "../model/review-evidence";
import type { StepsView } from "../model/review-steps";
import { PanelSection } from "./panel-section";

type StepsSectionProps = {
  steps: StepsView;
  /** A note under the steps: "Why nobody was asked" after an automatic stop (02.8). */
  note?: NoteView | null;
};

/**
 * The action's steps (02.1 preview, 02.2 progress, 02.3 done). While the
 * action runs, the list is a polite live region: a screen reader hears
 * each step change once, without being interrupted.
 */
export function StepsSection({ steps, note }: StepsSectionProps) {
  return (
    <PanelSection heading={steps.heading} meta={steps.meta}>
      <div aria-live={steps.live ? "polite" : undefined}>
        <Steps>
          {steps.steps.map((step) => (
            <StepRow
              key={step.number}
              state={step.state}
              number={step.number}
              text={step.text}
              status={step.status}
            />
          ))}
        </Steps>
      </div>
      {note ? <Callout tone={note.tone} label={note.label} message={note.message} /> : null}
    </PanelSection>
  );
}
