/**
 * Which state of the review panel a finding is in (Figma 02.1 to 02.13).
 * Decided from the data alone: the finding's type and status, and where
 * its action stands.
 */
import type { Action, Insight } from "@/api";

export type ReviewPhase =
  /** A proposal waits for approval (02.1, 02.9, 02.11, 02.12). */
  | "proposal"
  /** Watched, low confidence or blocked: nothing proposed (02.10). */
  | "watching"
  /** Reserved capacity unused: reported, never stopped (02.13). */
  | "commitment"
  /** Approved and running its steps (02.2). */
  | "running"
  /** The stop finished (02.3, 02.7, 02.8). */
  | "done"
  /** Restarting after Undo (02.5). */
  | "undoing"
  /** Running again after Undo (02.6). */
  | "undone"
  /** A step or the restart failed (02.16, 02.18, 02.19: card 5d). */
  | "failed"
  /** The re-check found a reason not to act (02.14, 02.15: card 5d). */
  | "cancelled"
  /** Dismissed, muted, or resolved without a stop of Guardian's. */
  | "closed"
  /** A budget finding: its own panel (03.x: card 5d). */
  | "budget";

const CLOSED: readonly Insight["status"][] = ["resolved", "dismissed", "muted"];

export function reviewPhase(insight: Insight, action: Action | null): ReviewPhase {
  if (insight.type === "budget-forecast") return "budget";
  if (action) {
    switch (action.status) {
      case "approved":
      case "running":
        return "running";
      case "completed":
        return "done";
      case "undoing":
        return "undoing";
      case "undone":
        return "undone";
      case "failed":
        return "failed";
      case "cancelled":
        // A re-check that said no was approved by someone; a withdrawn proposal was not.
        if (action.approvedBy !== null) return "cancelled";
        break;
      case "proposed":
        if (insight.status === "open") return "proposal";
        break;
    }
  }
  if (CLOSED.includes(insight.status)) return "closed";
  if (insight.type === "unused-commitment") return "commitment";
  return "watching";
}
