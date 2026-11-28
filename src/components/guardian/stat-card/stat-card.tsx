import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { Card } from "@/components/guardian/card/card";
import { TickMeter, type TickMeterTone } from "@/components/guardian/tick-meter/tick-meter";
import { TruncatedText } from "@/components/guardian/truncated-text/truncated-text";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/** What kind of figure the card shows. It decides the color of the figure and the icon. */
type StatCardTone = "neutral" | "wasted";

const toneClass: Record<StatCardTone, { text: string; meter: TickMeterTone }> = {
  /** The everyday card: figure and icon in the main text color, an indigo meter. */
  neutral: { text: "text-foreground", meter: "brand" },
  /** Ember. Only for the card that shows wasted money. */
  wasted: { text: "text-money-wasted", meter: "wasted" },
};

/** The tick meter along the bottom of a Stat Card. */
type StatCardMeter = {
  /** How full the meter is, from 0 to 100. */
  value: number;
  /** What it measures, for screen readers: "Budget used". */
  label: string;
  /** The value in words, for screen readers: "82% of budget used". Left out, "82%" is read. */
  valueText?: string;
  /** The color of the filled ticks. Left out, it follows the card: indigo, or ember when wasted. */
  tone?: TickMeterTone;
};

type StatCardProps = Omit<ComponentProps<"div">, "children"> & {
  /**
   * "neutral" (default) or "wasted". Color is never the only signal: the
   * caption must say the same in words ("Wasted right now").
   */
  tone?: StatCardTone;
  /** The icon in the round badge, from lucide: `icon={Wallet}`. It is decoration. */
  icon: LucideIcon;
  /** The big figure, already formatted: "$8,240.00". This component never formats numbers. */
  value: string;
  /** A short note after the figure, on its baseline: "of $10,000", "per hour". */
  unit?: string;
  /** The line under the figure that says what it is: "Budget used · 82%". */
  caption: string;
  /**
   * The small note at the top right: "runs out Wed PM", "+18% vs October".
   * Write a change with its sign or a word, so its direction never
   * depends on color. Cut off with "…" and a tooltip when too long.
   */
  note?: string;
  /** The tick meter along the bottom. Leave it out for a card with nothing to measure yet. */
  meter?: StatCardMeter;
};

/**
 * One of the four overview cards at the top of the dashboard: an icon, a
 * short note, one big figure, a caption and a tick meter.
 *
 * It is a `Card` on the sunken surface with the dot texture laid over it.
 * It fills the width of its container (273px on the dashboard, where four
 * share a row) and is 168px tall with a meter.
 *
 * Long content: the note is cut off with a tooltip, the unit drops under
 * the figure when the two do not fit side by side, and the caption wraps.
 *
 * Screen readers get the note, the figure, the caption and the meter, in
 * that order. The icon and the texture are decoration.
 */
function StatCard({
  tone = "neutral",
  icon,
  value,
  unit,
  caption,
  note,
  meter,
  className,
  ...props
}: StatCardProps) {
  const look = toneClass[tone];

  return (
    <Card
      surface="sunken"
      data-slot="stat-card"
      data-tone={tone}
      className={cn("relative flex flex-col gap-5 p-4", className)}
      {...props}
    >
      {/* Reaches over the 1px outline, so the dots start at the card's corner as in Figma. */}
      <span
        data-slot="stat-card-texture"
        aria-hidden="true"
        className="pixel-texture pointer-events-none absolute -inset-px"
      />
      <div className="relative flex items-center justify-between gap-3">
        <span
          data-slot="stat-card-icon"
          aria-hidden="true"
          className={cn(
            "border-highlight/8 bg-highlight/5 flex size-9 shrink-0 items-center justify-center rounded-full border",
            look.text,
          )}
        >
          <Icon icon={icon} />
        </span>
        {note ? (
          <span className="min-w-0">
            <TruncatedText
              data-slot="stat-card-note"
              text={note}
              className="text-metric-sm text-muted-foreground"
            />
          </span>
        ) : null}
      </div>
      <div className="relative flex flex-col gap-2">
        <div className="flex flex-col gap-1">
          <p className="flex flex-wrap items-baseline gap-x-1">
            <span data-slot="stat-card-value" className={cn("text-figure-lg", look.text)}>
              {value}
            </span>
            {unit ? (
              <span data-slot="stat-card-unit" className="text-caption text-muted-foreground">
                {unit}
              </span>
            ) : null}
          </p>
          <p data-slot="stat-card-caption" className="text-caption text-muted-foreground">
            {caption}
          </p>
        </div>
        {meter ? (
          <TickMeter
            value={meter.value}
            tone={meter.tone ?? look.meter}
            label={meter.label}
            valueText={meter.valueText}
            className="w-full"
          />
        ) : null}
      </div>
    </Card>
  );
}

export { StatCard };
export type { StatCardMeter, StatCardProps, StatCardTone };
