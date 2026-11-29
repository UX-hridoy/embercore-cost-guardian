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
  /**
   * Optional. What screen readers hear instead of the label, for example
   * "Guardian is watching". Give it when the label changes more often than
   * the state (a clock such as "Checked 40 s ago"): only this text is in
   * the live region, so change it only when the state changes. The visible
   * label is then hidden from screen readers. Without it, the label itself
   * is announced.
   */
  announcement?: string;
};

/**
 * The small status in the page header that says what Guardian is doing.
 *
 * It keeps the 16px of room on each side that the Figma component has, so
 * it sits in the header without extra spacing. The dot does not move.
 *
 * It is a status region: a screen reader reads its words again whenever
 * they change, without moving focus. The dot is decoration.
 *
 * - Without `announcement`, the label is the status region. Change the
 *   label only when the wording should be heard again (a new state, or a
 *   coarse step such as a minute), not on every tick of a clock.
 * - With `announcement`, the label can be as precise as the screen needs
 *   ("Checked 40 s ago", updated every 10 seconds) and stays silent. The
 *   announcement sits in a visually hidden status region and is the only
 *   thing screen readers hear.
 */
function AgentStatus({ tone, label, announcement, className, ...props }: AgentStatusProps) {
  const hasAnnouncement = announcement !== undefined;

  return (
    <div
      data-slot="agent-status"
      data-tone={tone}
      role={hasAnnouncement ? undefined : "status"}
      className={cn("relative inline-flex items-center gap-2 px-4", className)}
      {...props}
    >
      <span
        data-slot="agent-status-dot"
        aria-hidden="true"
        className={cn("size-1.5 shrink-0 rounded-full", dotClass[tone])}
      />
      <span
        data-slot="agent-status-label"
        aria-hidden={hasAnnouncement || undefined}
        className="text-foreground text-sm font-medium whitespace-nowrap"
      >
        {label}
      </span>
      {hasAnnouncement ? (
        <span data-slot="agent-status-announcement" role="status" className="sr-only">
          {announcement}
        </span>
      ) : null}
    </div>
  );
}

export { AgentStatus };
export type { AgentStatusProps, AgentStatusTone };
