import { MetaChip } from "@/components/guardian/meta-chip/meta-chip";
import { StatusBadge } from "@/components/guardian/status-badge/status-badge";
import { SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

import type { ReviewHeader } from "../model/review-header";

/**
 * The top of the review panel (Figma 02.1, 03.1): the status mark beside the
 * eyebrow and headline, the line under them, and the meta chips. The
 * headline is the panel's title and the line its description, so a
 * screen reader announces both when the panel opens.
 */
export function PanelHeader({ header }: { header: ReviewHeader }) {
  return (
    <SheetHeader>
      <div className="flex items-center gap-3.5">
        <StatusBadge tone={header.tone} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-label-caps text-muted-foreground">{header.eyebrow}</p>
          <SheetTitle className="text-foreground">{header.title}</SheetTitle>
        </div>
      </div>
      <SheetDescription>{header.description}</SheetDescription>
      <div className="flex flex-wrap gap-1.5">
        {header.chips.map((chip) =>
          chip.kind === "owner" ? (
            <MetaChip
              key={chip.kind}
              kind="owner"
              initial={chip.initial ?? ""}
              label={chip.label}
            />
          ) : (
            <MetaChip key={chip.kind} kind={chip.kind} label={chip.label} />
          ),
        )}
      </div>
    </SheetHeader>
  );
}
