import { Callout } from "@/components/guardian/callout/callout";
import { KeyValueList, KeyValueRow } from "@/components/guardian/key-value-row/key-value-row";

import type { ChangesView } from "../model/review-changes";
import { PanelSection } from "./panel-section";

/** "What will change" and its siblings: icon rows, then any warning (02.1, 02.12). */
export function ChangesSection({ changes }: { changes: ChangesView }) {
  return (
    <PanelSection heading={changes.heading}>
      <KeyValueList>
        {changes.rows.map((row) => (
          <KeyValueRow
            key={row.label}
            layout="icon"
            icon={row.icon}
            label={row.label}
            value={row.value}
            amount={row.amount}
          />
        ))}
      </KeyValueList>
      {changes.notes.map((note) => (
        <Callout key={note.label} tone={note.tone} label={note.label} message={note.message} />
      ))}
    </PanelSection>
  );
}
