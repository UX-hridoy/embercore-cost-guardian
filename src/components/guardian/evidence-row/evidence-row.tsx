import { Check, TriangleAlert } from "lucide-react";
import type { ComponentProps } from "react";

import {
  SignalSparkline,
  type SignalSparklineTrend,
} from "@/components/guardian/signal-sparkline/signal-sparkline";
import { TruncatedText } from "@/components/guardian/truncated-text/truncated-text";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/** How one signal stands against its idle rule. */
type EvidenceState = "idle" | "not-idle" | "busy" | "unavailable";

const states: Record<
  EvidenceState,
  {
    /** The result in words, read by screen readers ahead of the rule. */
    result: string;
    /** How the 48-hour picture is colored after the change. */
    trend: SignalSparklineTrend;
    /** The color of the "now" value. */
    now: string;
  }
> = {
  /** Meets the rule: a mint check before the rule, and the trend drawn as dropped. */
  idle: { result: "Meets the idle rule", trend: "dropped", now: "text-foreground" },
  /** The one signal that disagrees in an otherwise idle finding: an amber warning icon and value. */
  "not-idle": {
    result: "Does not meet the idle rule",
    trend: "steady",
    now: "text-status-warning",
  },
  /** Does not meet the rule on a machine that is simply busy: no mark, plain text. */
  busy: { result: "Does not meet the idle rule", trend: "steady", now: "text-foreground" },
  /** The signal cannot be read (the helper program is missing): the value steps back to grey. */
  unavailable: { result: "Could not be checked", trend: "steady", now: "text-muted-foreground" },
};

/**
 * The one column definition for an evidence list. The header and every row
 * use it, so a heading can never drift away from the values under it.
 *
 * Columns, as in Figma (Evidence Row 28091:33300): the signal's name takes
 * the room that is left, then the trend (72px), the value now (120px) and
 * the rule (104px), 16px apart, with 16px at each end. Sizes are steps of
 * the 4px spacing scale.
 */
const evidenceColumns =
  "grid grid-cols-[minmax(0,1fr)_--spacing(18)_--spacing(30)_--spacing(26)] items-center gap-x-4 px-4";

type EvidenceListProps = Omit<ComponentProps<"div">, "role" | "aria-label"> & {
  /** The name of the list, for screen readers: "Signals checked". */
  label: string;
};

/**
 * The framed list that holds an `EvidenceListHeader` and its
 * `EvidenceRow`s: a 1px `border` outline with 8px corners, as in the
 * review panel.
 *
 * To assistive technology it is a table, so a screen reader reads each
 * value with its column heading ("Now, 4%"). It is built from `div`s with
 * table roles because the rows are laid out on a grid.
 */
function EvidenceList({ label, className, ...props }: EvidenceListProps) {
  return (
    <div
      data-slot="evidence-list"
      role="table"
      aria-label={label}
      className={cn("border-border flex flex-col overflow-hidden rounded-md border", className)}
      {...props}
    />
  );
}

type EvidenceListHeaderProps = Omit<ComponentProps<"div">, "children" | "role"> & {
  /** The heading over the signal names: "Signal". */
  signal: string;
  /** The heading over the trend pictures, naming their time range: "48 h". */
  trend: string;
  /** The heading over the current values: "Now". */
  now: string;
  /** The heading over the rules: "Idle when". */
  rule: string;
};

/**
 * The heading row of an evidence list: small caps labels in the main text
 * color on the `muted` fill, with a `border` line below. 36px tall.
 */
function EvidenceListHeader({
  signal,
  trend,
  now,
  rule,
  className,
  ...props
}: EvidenceListHeaderProps) {
  return (
    <div
      data-slot="evidence-list-header"
      role="row"
      className={cn(
        evidenceColumns,
        "border-border bg-muted text-label-caps text-foreground h-9 border-b",
        className,
      )}
      {...props}
    >
      {[signal, trend, now, rule].map((heading, index) => (
        <span key={index} role="columnheader" className="truncate">
          {heading}
        </span>
      ))}
    </div>
  );
}

type EvidenceRowProps = Omit<ComponentProps<"div">, "children" | "role"> & {
  /**
   * "idle" (meets the rule), "not-idle" (the signal that disagrees, in
   * amber), "busy" (does not meet it, plain) or "unavailable" (cannot be
   * read). The caller decides; the idle rules live with the data.
   */
  state: EvidenceState;
  /** The signal's name: "GPU use". One line, cut off with a tooltip. */
  signal: string;
  /** The value now, already formatted: "4%", "1.2 GB, flat", "Unavailable". */
  now: string;
  /** The rule it is checked against: "under 10%", "needs the helper". */
  rule: string;
  /**
   * The readings behind the trend picture, oldest first, about 18 of
   * them. Leave it out for a signal with no trend to draw ("Last
   * activity"); the trend cell is then empty. Never drawn when the state
   * is "unavailable".
   */
  values?: readonly number[];
  /** The reading that fills a tick completely, for example 100 for a percentage. */
  max?: number;
  /** The position in `values` of the first reading after the change. Left out, the middle. */
  splitAt?: number;
};

/**
 * One signal in the review panel's evidence list: its name, a small
 * picture of the last 48 hours, the value now and the rule it is checked
 * against. Use it inside an `EvidenceList`.
 *
 * 44px tall with a `border-subtle` line below; the last row of the list
 * has no line, worked out from its position. Every text stays on one line
 * and is cut off with a tooltip when it does not fit its column.
 *
 * Never color alone: a met rule has a check, the disagreeing signal has a
 * warning icon, and screen readers get the result in words ahead of the
 * rule ("Meets the idle rule: under 10%"). The trend picture is
 * decoration, because the value beside it says where the signal stands.
 */
function EvidenceRow({
  state,
  signal,
  now,
  rule,
  values,
  max,
  splitAt,
  className,
  ...props
}: EvidenceRowProps) {
  const look = states[state];
  const showTrend = values !== undefined && state !== "unavailable";

  return (
    <div
      data-slot="evidence-row"
      data-state={state}
      role="row"
      className={cn(
        evidenceColumns,
        "border-border-subtle h-11 border-b last:border-b-0",
        className,
      )}
      {...props}
    >
      <div role="rowheader" className="min-w-0 text-left font-normal">
        <TruncatedText
          data-slot="evidence-row-signal"
          text={signal}
          className="text-foreground text-sm"
        />
      </div>
      <div role="cell" data-slot="evidence-row-trend" className="flex items-center">
        {showTrend ? (
          <SignalSparkline values={values} trend={look.trend} max={max} splitAt={splitAt} />
        ) : null}
      </div>
      <div role="cell" className={cn("flex min-w-0 items-center gap-1.5", look.now)}>
        {state === "not-idle" ? <Icon icon={TriangleAlert} className="size-3.5" /> : null}
        <TruncatedText
          data-slot="evidence-row-now"
          text={now}
          className="text-mono-sm min-w-0 flex-1"
        />
      </div>
      <div role="cell" className="text-muted-foreground flex min-w-0 items-center gap-1.5">
        {state === "idle" ? <Icon icon={Check} className="text-status-success size-3" /> : null}
        <span data-slot="evidence-row-result" className="sr-only">{`${look.result}: `}</span>
        <TruncatedText
          data-slot="evidence-row-rule"
          text={rule}
          className="text-caption min-w-0 flex-1"
        />
      </div>
    </div>
  );
}

export { EvidenceList, EvidenceListHeader, EvidenceRow, evidenceColumns };
export type { EvidenceListHeaderProps, EvidenceListProps, EvidenceRowProps, EvidenceState };
