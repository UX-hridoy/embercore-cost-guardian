"use client";

import { Calendar, Clock, Cpu, Folder, MapPin, Zap, type LucideIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState, type ComponentProps } from "react";

import { Icon } from "@/components/ui/icon";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/** The kinds of fact that are drawn with an icon. */
type MetaChipIconKind = "region" | "capacity" | "project" | "date" | "time" | "gpu";

/** What kind of fact the chip holds. It decides what sits before the text. */
type MetaChipKind = "owner" | MetaChipIconKind;

const kindIcon: Record<MetaChipIconKind, LucideIcon> = {
  /** Where the resource runs: "us-east". */
  region: MapPin,
  /** How the capacity is paid for: "on-demand", "reserved until Mar 2027". */
  capacity: Zap,
  /** The project it belongs to: "llm-research". */
  project: Folder,
  /** A day: "resets Dec 1". */
  date: Calendar,
  /** A time of day or a duration: "next in 5 min". */
  time: Clock,
  /** The GPU model. */
  gpu: Cpu,
};

type MetaChipBaseProps = Omit<ComponentProps<"span">, "children"> & {
  /** The fact itself, on one line: "us-east", "maya@acme.ai". */
  label: string;
};

type MetaChipProps = MetaChipBaseProps &
  (
    | {
        /** A person. Drawn with a small round avatar instead of an icon. */
        kind: "owner";
        /** The one letter shown in the avatar, for example "M". */
        initial: string;
      }
    | {
        /** "region", "capacity", "project", "date", "time" or "gpu". */
        kind: MetaChipIconKind;
        initial?: never;
      }
  );

/**
 * A 28px pill holding one small fact about a resource: who owns it, where
 * it runs, how it is paid for. Put several in a row that wraps, 6px apart.
 *
 * The chip is as wide as its text and never wider than its container. A
 * label that does not fit is cut off with "…"; the chip then becomes a Tab
 * stop and shows the full text in the kit Tooltip on hover or focus. A
 * label that fits has no tooltip and is not a Tab stop. Finding out
 * whether it fits needs a measurement in the browser, which is why this is
 * a client component.
 *
 * The icon and the avatar are decoration; a screen reader reads the label.
 *
 * Spacing: in Figma this chip's 1px outline takes room in the layout, so
 * the padding here is the Figma padding as it stands (4px before the
 * avatar, 8px before an icon, 10px after the label), with the border
 * outside it.
 */
function MetaChip({ kind, label, initial, className, ...props }: MetaChipProps) {
  const labelRef = useRef<HTMLSpanElement>(null);
  const [isCutOff, setIsCutOff] = useState(false);
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);

  // Watch the label, so the tooltip and the Tab stop exist only while the
  // text is cut off. Measured once before the first paint, then whenever
  // the label changes size.
  useLayoutEffect(() => {
    const labelElement = labelRef.current;
    if (!labelElement) return;

    const measure = () => {
      setIsCutOff(labelElement.scrollWidth > labelElement.clientWidth);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(labelElement);
    return () => observer.disconnect();
  }, [label]);

  return (
    <span
      data-slot="meta-chip"
      data-kind={kind}
      className={cn(
        "border-border-subtle bg-surface-sunken text-caption text-foreground inline-flex h-7 max-w-full items-center gap-1.5 rounded-full border pr-2.5",
        "has-focus-visible:ring-ring/55 has-focus-visible:ring-focus",
        kind === "owner" ? "pl-1" : "pl-2",
        className,
      )}
      {...props}
    >
      {kind === "owner" ? (
        <span
          data-slot="meta-chip-avatar"
          aria-hidden="true"
          className="bg-primary-subtle text-avatar text-data-secondary flex size-4 shrink-0 items-center justify-center rounded-full"
        >
          {initial}
        </span>
      ) : (
        <Icon icon={kindIcon[kind]} className="text-data-secondary size-3" />
      )}
      <TooltipProvider>
        <Tooltip open={isCutOff && isTooltipOpen} onOpenChange={setIsTooltipOpen}>
          <TooltipTrigger asChild>
            <span
              ref={labelRef}
              data-slot="meta-chip-label"
              tabIndex={isCutOff ? 0 : undefined}
              className="min-w-0 truncate outline-none"
            >
              {label}
            </span>
          </TooltipTrigger>
          <TooltipContent>{label}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </span>
  );
}

export { MetaChip };
export type { MetaChipKind, MetaChipProps };
