import { cloneElement, type ComponentProps, type ReactElement } from "react";

import { GpuBars } from "@/components/guardian/gpu-bars/gpu-bars";
import { TickMeter } from "@/components/guardian/tick-meter/tick-meter";
import { TruncatedText } from "@/components/guardian/truncated-text/truncated-text";
import { cn } from "@/lib/utils";

/** The small picture in the second column: GPU bars, or a tick meter. */
type ResourceVisual = "bars" | "meter";

/**
 * The one column definition for a resource list. The header and every row
 * use the same entry, so a heading can never drift away from the figures
 * under it.
 *
 * Columns, as in Figma (Resource Row 28091:33270): the name takes the room
 * that is left, then the picture (76px for GPU bars, 120px for a meter),
 * the share (52px) and the cost (96px), 16px apart, with 24px at each end.
 * Sizes are steps of the 4px spacing scale.
 */
const resourceColumns: Record<ResourceVisual, string> = {
  bars: "grid grid-cols-[minmax(0,1fr)_--spacing(19)_--spacing(13)_--spacing(24)] items-center gap-x-4 px-6",
  meter:
    "grid grid-cols-[minmax(0,1fr)_--spacing(30)_--spacing(13)_--spacing(24)] items-center gap-x-4 px-6",
};

type ResourceListProps = Omit<ComponentProps<"div">, "role" | "aria-label"> & {
  /** The name of the list, for screen readers: "Clusters", "What is driving spend". */
  label: string;
};

/**
 * The list that holds a `ResourceListHeader` and its `ResourceRow`s.
 *
 * To assistive technology it is a table: a screen reader reads each figure
 * with its column heading ("Use, 4%"). It is built from `div`s with table
 * roles instead of `<table>` because the rows are laid out on a grid, and
 * because the rows may sit in a `ScrollArea` under a header that stays
 * put. When the rows scroll, wrap only the rows:
 * `<ResourceList><ResourceListHeader /><ScrollArea>rows</ScrollArea></ResourceList>`,
 * and give that `ScrollArea` no `label`.
 */
function ResourceList({ label, className, ...props }: ResourceListProps) {
  return (
    <div
      data-slot="resource-list"
      role="table"
      aria-label={label}
      className={cn("flex flex-col", className)}
      {...props}
    />
  );
}

type ResourceListHeaderProps = Omit<ComponentProps<"div">, "children" | "role"> & {
  /** "bars" or "meter": the same value its rows have. */
  visual: ResourceVisual;
  /** The heading over the names: "Cluster", "Driving spend". */
  name: string;
  /** The heading over the picture: "GPUs", "Share". */
  picture: string;
  /**
   * The heading over the share: "Use". Leave it out when the picture's
   * heading covers both, as "Share" does in the spend list; that heading
   * then spans the two columns.
   */
  share?: string;
  /** The heading over the cost: "Cost", "Month". */
  cost: string;
};

/**
 * The heading row of a resource list: small caps labels over the columns,
 * with a `border` line below. 41px tall, as in Figma.
 */
function ResourceListHeader({
  visual,
  name,
  picture,
  share,
  cost,
  className,
  ...props
}: ResourceListHeaderProps) {
  return (
    <div
      data-slot="resource-list-header"
      role="row"
      className={cn(
        resourceColumns[visual],
        "border-border text-label-caps text-muted-foreground border-b py-3",
        className,
      )}
      {...props}
    >
      <span role="columnheader" className="truncate">
        {name}
      </span>
      <span
        role="columnheader"
        aria-colspan={share ? undefined : 2}
        className={cn("truncate", !share && "col-span-2")}
      >
        {picture}
      </span>
      {share ? (
        <span role="columnheader" className="truncate text-right">
          {share}
        </span>
      ) : null}
      <span role="columnheader" className="truncate text-right">
        {cost}
      </span>
    </div>
  );
}

type ResourceRowProps = Omit<ComponentProps<"div">, "children" | "role" | "title"> & {
  /** The resource's name: "training-cluster-2". One line, cut off with a tooltip. */
  title: string;
  /**
   * The line under the name: "3 × H100 · idle 24 h". One line, cut off
   * with a tooltip. In the wasted tone it must say why in words ("idle"),
   * because the ember color alone is not enough.
   */
  subtitle: string;
  /** The share, already formatted: "92%". */
  share: string;
  /** The cost, already formatted: "$8.97/hr". It never wraps; a very long one is cut off. */
  cost: string;
  /**
   * The real control that opens this resource, given with no content:
   * `<button type="button" onClick={open} />` or `<Link href="…" />`. The
   * row puts the title inside it and stretches its click area over the
   * whole row. Leave it out for a row that opens nothing.
   */
  control?: ReactElement<{ className?: string; "data-slot"?: string }>;
} & (
    | {
        /** "bars" draws one small bar per GPU. */
        visual: "bars";
        /** How busy each GPU is, 0 to 100, one number per GPU. The first four are drawn. */
        utilization: readonly number[];
        /**
         * "wasted" turns the bars, the subtitle and the share ember, for a
         * cluster that is idle and costing money. "default" otherwise.
         */
        tone?: "default" | "wasted";
        percent?: never;
      }
    | {
        /** "meter" draws a tick meter filled to `percent`. */
        visual: "meter";
        /** How full the meter is, 0 to 100: the same number the share shows. */
        percent: number;
        utilization?: never;
        tone?: never;
      }
  );

/**
 * One resource in a list: its name and a line about it, a small picture,
 * a share and a cost. Used for the cluster list and the spend list in the
 * dashboard's zone cards. Use it inside a `ResourceList`.
 *
 * 65px tall with a `border-subtle` line below; the last row of the list
 * has no line, worked out from its position.
 *
 * States, from board 06.2:
 * - hover: the `muted` fill. Decoration only, as on a table row.
 * - keyboard focus: the same fill and a 2px ring inside the row's edge,
 *   shown while the row's `control` has focus.
 *
 * A row is never a button itself. What opens something is the `control`
 * inside it, a real link or button that a keyboard can reach.
 *
 * Screen readers: the picture is decoration, because the subtitle and the
 * share beside it say the same thing in words.
 */
function ResourceRow({
  title,
  subtitle,
  share,
  cost,
  control,
  visual,
  utilization,
  percent,
  tone = "default",
  className,
  ...props
}: ResourceRowProps) {
  const isWasted = tone === "wasted";
  const titleClass = "text-foreground text-sm";

  return (
    <div
      data-slot="resource-row"
      data-visual={visual}
      data-tone={tone}
      role="row"
      className={cn(
        resourceColumns[visual],
        "border-border-subtle hover:bg-muted relative border-b py-3.5 transition-colors last:border-b-0 motion-reduce:transition-none",
        "has-[[data-slot=resource-row-control]:focus-visible]:bg-muted has-[[data-slot=resource-row-control]:focus-visible]:inset-ring-ring has-[[data-slot=resource-row-control]:focus-visible]:inset-ring-2",
        className,
      )}
      {...props}
    >
      <div role="rowheader" className="min-w-0 text-left font-normal">
        {control ? (
          <TruncatedText text={title} asChild>
            {cloneElement(
              control,
              {
                "data-slot": "resource-row-control",
                className: cn(
                  titleClass,
                  "w-full text-left outline-none after:absolute after:inset-0",
                  control.props.className,
                ),
              },
              title,
            )}
          </TruncatedText>
        ) : (
          <TruncatedText data-slot="resource-row-title" text={title} className={titleClass} />
        )}
        <TruncatedText
          data-slot="resource-row-subtitle"
          text={subtitle}
          className={cn(
            "text-xs data-cut-off:relative data-cut-off:z-1",
            isWasted ? "text-money-wasted" : "text-muted-foreground",
          )}
        />
      </div>
      <div role="cell" data-slot="resource-row-visual" className="flex items-center">
        {visual === "bars" ? (
          <GpuBars state={isWasted ? "idle" : "busy"} utilization={utilization} />
        ) : (
          /* The share beside the meter says the same number, so it has no label. */
          <TickMeter value={percent} className="h-3.5 w-full" />
        )}
      </div>
      <div
        role="cell"
        data-slot="resource-row-share"
        className={cn(
          "text-mono-sm text-right",
          isWasted ? "text-money-wasted" : "text-foreground",
        )}
      >
        {share}
      </div>
      <div role="cell" className="min-w-0">
        <TruncatedText
          data-slot="resource-row-cost"
          text={cost}
          className="text-mono-sm text-foreground text-right data-cut-off:relative data-cut-off:z-1"
        />
      </div>
    </div>
  );
}

export { ResourceList, ResourceListHeader, ResourceRow, resourceColumns };
export type { ResourceListHeaderProps, ResourceListProps, ResourceRowProps, ResourceVisual };
