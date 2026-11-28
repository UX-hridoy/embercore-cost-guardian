import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** The state Guardian is in. It decides the color of the dot. */
type AgentStatusTone = "live" | "stale" | "paused" | "offline";

const dotClass: Record<AgentStatusTone, string> = {
  /** Mint. Guardian is checking and its data is fresh. */
  live: "bg-status-success",
  /** Amber. The newest data is more than 10 minutes old. */
  stale: "bg-status-warning",
  /** Grey. Guardian is paused, or the page is still loading. */
  paused: "bg-muted-foreground",
  /** Red. Guardian cannot reach the platform. */
  offline: "bg-status-danger",
};

type AgentStatusProps = Omit<ComponentProps<"div">, "children" | "role"> & {
  /** "live", "stale", "paused" or "offline". */
  tone: AgentStatusTone;
  /**
   * The words beside the dot: "Checked 40 s ago", "Data is 12 min old",
   * "Guardian is paused", "Not connected". They carry the meaning; the dot
   * only repeats it in color, so the wording must make the state clear.
   */
  label: string;
};

/**
 * The small status in the page header that says what Guardian is doing.
 *
 * It keeps the 16px of room on each side that the Figma component has, so
 * it sits in the header without extra spacing. The dot does not move.
 *
 * It is a status region: a screen reader reads the label again whenever it
 * changes, without moving focus. Change the label only when the wording
 * should be heard again (a new state, or a coarse step such as a minute),
 * not on every tick of a clock. The dot is decoration.
 */
function AgentStatus({ tone, label, className, ...props }: AgentStatusProps) {
  return (
    <div
      data-slot="agent-status"
      data-tone={tone}
      role="status"
      className={cn("inline-flex items-center gap-2 px-4", className)}
      {...props}
    >
      <span
        data-slot="agent-status-dot"
        aria-hidden="true"
        className={cn("size-1.5 shrink-0 rounded-full", dotClass[tone])}
      />
      <span className="text-foreground text-sm font-medium whitespace-nowrap">{label}</span>
    </div>
  );
}

export { AgentStatus };
export type { AgentStatusProps, AgentStatusTone };
