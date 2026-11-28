import {
  CircleSlash,
  Clock,
  Coins,
  HardDrive,
  Lock,
  Power,
  RotateCcw,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import type { ComponentProps } from "react";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/** What the fact is about. It picks the icon and its color together. */
type KeyValueIcon = "stop" | "keep" | "lose" | "save" | "lock" | "time" | "restart" | "info";

const icons: Record<KeyValueIcon, { icon: LucideIcon; className: string }> = {
  /** Power: what stops, or what was stopped. */
  stop: { icon: Power, className: "text-data-secondary" },
  /** Mint drive: what is kept safe. */
  keep: { icon: HardDrive, className: "text-status-success" },
  /** Amber slashed circle: what is not kept. */
  lose: { icon: CircleSlash, className: "text-status-warning" },
  /** Mint coins: money saved. */
  save: { icon: Coins, className: "text-money-saved" },
  /** Grey lock: what is left untouched. */
  lock: { icon: Lock, className: "text-muted-foreground" },
  /** Clock: when something happens. */
  time: { icon: Clock, className: "text-data-secondary" },
  /** Turning arrow: what restarts or resumes. */
  restart: { icon: RotateCcw, className: "text-data-secondary" },
  /** Shield: information only. */
  info: { icon: ShieldCheck, className: "text-data-secondary" },
};

type KeyValueListProps = ComponentProps<"dl"> & {
  /**
   * "vertical" (default) stacks the rows with a line between them, as in
   * the "What will change" list. "horizontal" sets them side by side at
   * equal widths, 24px apart, with no lines, as in a zone card's footer.
   */
  orientation?: "vertical" | "horizontal";
};

/**
 * The list that holds Key Value Rows. Every row must sit inside one.
 *
 * It is a description list (`<dl>`): the HTML element for labels paired
 * with values, which is how a screen reader announces them. The line
 * between rows belongs to the list, not to a row, so the first row never
 * has a line above it.
 */
function KeyValueList({ orientation = "vertical", className, ...props }: KeyValueListProps) {
  return (
    <dl
      data-slot="key-value-list"
      data-orientation={orientation}
      className={cn(
        "flex",
        orientation === "vertical"
          ? "divide-border-subtle flex-col divide-y"
          : "gap-6 *:min-w-0 *:flex-1",
        className,
      )}
      {...props}
    />
  );
}

type KeyValueRowProps = Omit<ComponentProps<"div">, "children"> & {
  /** The small caps name of the fact: "Stops", "Not kept", "Watching". */
  label: string;
  /** The fact itself: "3 × H100 in training-cluster-2". It wraps when it is long. */
  value: string;
  /**
   * A figure that goes with the fact, already formatted: "$8.97/hr", "up
   * to $214.88/day". It never wraps.
   */
  amount?: string;
} & (
    | {
        /**
         * "row" (default) puts label, value and amount on one line.
         * "stacked" puts the label over the value.
         */
        layout?: "row" | "stacked";
        icon?: never;
      }
    | {
        /** "icon" adds an icon tile before the label and the value. */
        layout: "icon";
        /**
         * "stop", "keep", "lose", "save", "lock", "time", "restart" or
         * "info". The icon is decoration: the label must say the same
         * thing in words ("Keeps", "Not kept").
         */
        icon: KeyValueIcon;
      }
  );

const labelClass = "text-label-caps text-muted-foreground";
const valueClass = "text-foreground text-sm";
const amountClass = "text-mono-sm text-foreground whitespace-nowrap";

/**
 * One labelled fact, in three layouts. Use it inside a `KeyValueList`.
 *
 * The label is a `<dt>` (the term) and the value and amount are `<dd>`s
 * (its descriptions), so a screen reader reads "Stops: 3 × H100 in
 * training-cluster-2, $8.97/hr" as one item.
 *
 * In the icon layout the tile is placed over the row's left edge instead
 * of taking a column of its own, because the row of a description list may
 * hold only `<dt>` and `<dd>` elements. It sits inside the label and is
 * hidden from screen readers.
 */
function KeyValueRow({
  layout = "row",
  icon,
  label,
  value,
  amount,
  className,
  ...props
}: KeyValueRowProps) {
  if (layout === "icon" && icon) {
    const { icon: glyph, className: iconClass } = icons[icon];

    return (
      <div
        data-slot="key-value-row"
        data-layout={layout}
        data-icon={icon}
        className={cn(
          "relative grid items-center gap-x-3 gap-y-0.5 py-3 pl-11",
          amount ? "grid-cols-[minmax(0,1fr)_auto]" : "grid-cols-1",
          className,
        )}
        {...props}
      >
        <dt className={cn("col-start-1 row-start-1", labelClass)}>
          <span
            data-slot="key-value-icon"
            aria-hidden="true"
            className="border-border-subtle bg-surface-sunken absolute top-1/2 left-0 flex size-8 -translate-y-1/2 items-center justify-center rounded-md border"
          >
            <Icon icon={glyph} className={cn("size-3.75", iconClass)} />
          </span>
          {label}
        </dt>
        <dd className={cn("col-start-1 row-start-2", valueClass)}>{value}</dd>
        {amount ? (
          <dd
            data-slot="key-value-amount"
            className={cn("col-start-2 row-span-2 row-start-1", amountClass)}
          >
            {amount}
          </dd>
        ) : null}
      </div>
    );
  }

  return (
    <div
      data-slot="key-value-row"
      data-layout={layout}
      className={cn(
        "flex",
        layout === "stacked" ? "flex-col gap-1" : "items-baseline gap-4 py-3",
        className,
      )}
      {...props}
    >
      <dt className={cn(labelClass, layout === "row" && "w-24 shrink-0")}>{label}</dt>
      <dd className={cn(valueClass, layout === "row" && "min-w-0 flex-1")}>{value}</dd>
      {amount ? (
        <dd
          data-slot="key-value-amount"
          className={cn(amountClass, layout === "row" && "shrink-0")}
        >
          {amount}
        </dd>
      ) : null}
    </div>
  );
}

export { KeyValueList, KeyValueRow };
export type { KeyValueIcon, KeyValueListProps, KeyValueRowProps };
