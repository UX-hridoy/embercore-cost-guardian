import { Callout } from "@/components/guardian/callout/callout";
import {
  EvidenceList,
  EvidenceListHeader,
  EvidenceRow,
} from "@/components/guardian/evidence-row/evidence-row";

import type { EvidenceView } from "../model/review-evidence";
import { PanelSection } from "./panel-section";

/** "Why Guardian thinks it is idle": the signals, the line under them and any note (02.1, 02.9–02.11). */
export function EvidenceSection({ evidence }: { evidence: EvidenceView }) {
  return (
    <PanelSection heading="Why Guardian thinks it is idle" meta={evidence.agreement}>
      <EvidenceList label="Signals checked">
        <EvidenceListHeader signal="Signal" trend="48 h" now="Now" rule="Idle when" />
        {evidence.rows.map((row) => (
          <EvidenceRow
            key={row.signal}
            state={row.state}
            signal={row.name}
            now={row.now}
            rule={row.rule}
            values={row.values}
            max={row.max}
            splitAt={row.splitAt}
          />
        ))}
      </EvidenceList>
      {evidence.summary ? (
        <p className="text-caption text-muted-foreground">{evidence.summary}</p>
      ) : null}
      {evidence.note ? (
        <Callout
          tone={evidence.note.tone}
          label={evidence.note.label}
          message={evidence.note.message}
        />
      ) : null}
    </PanelSection>
  );
}
