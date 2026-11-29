"use client";

import { useState } from "react";

import { useInsight } from "../shared/queries/use-insight";
import { BudgetContent } from "./budget/budget-panel";
import { PanelSkeleton } from "./parts/panel-states";
import { ReviewContent } from "./review-content";

type PanelKind = "budget" | "idle";

/**
 * Which panel a finding opens in: the budget review (Figma 03.x) for a
 * budget forecast, the idle review (02.x) for everything else. Both read
 * the same cached finding, so choosing costs no extra request; a finding
 * that fails to load is handled by the idle review's states.
 *
 * The choice is made once, when the finding first answers, and kept: a
 * later refetch (for example the one a newly mounted panel starts after an
 * error) must not swap the panel for a skeleton and back.
 */
export function PanelContent({ findingId, onClose }: { findingId: string; onClose: () => void }) {
  const detail = useInsight(findingId);
  const [kind, setKind] = useState<PanelKind | null>(null);
  const answered: PanelKind | null = detail.data
    ? detail.data.insight.type === "budget-forecast"
      ? "budget"
      : "idle"
    : detail.isError
      ? "idle"
      : null;
  if (kind === null && answered !== null) setKind(answered);

  const shown = kind ?? answered;
  if (shown === null) return <PanelSkeleton />;
  return shown === "budget" ? (
    <BudgetContent findingId={findingId} onClose={onClose} />
  ) : (
    <ReviewContent findingId={findingId} onClose={onClose} />
  );
}
