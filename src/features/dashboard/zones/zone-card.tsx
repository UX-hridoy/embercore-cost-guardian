import type { ReactNode } from "react";

import { Card } from "@/components/guardian/card/card";
import { ZoneHeader } from "@/components/guardian/zone-header/zone-header";
import { cn } from "@/lib/utils";

type ZoneCardProps = {
  title: string;
  /** "Now" or "Future". */
  tag: string;
  /** The quiet link at the right of the title row. */
  link: ReactNode;
  /** The finding, figures, chart and buttons. Spread to fill the card's height. */
  body: ReactNode;
  /** The resource list under the body. */
  list: ReactNode;
  /** The three facts at the bottom. */
  footer: ReactNode;
  /**
   * The smallest space between the body's parts. "loose" (24px) for Idle
   * Watchdog, whose content sets the height of both cards; "tight" (20px)
   * for Spend Guardrails, whose taller chart closes up to fit beside it,
   * as Figma's space-between does (20.67px on 01.2 and 01.4).
   */
  bodyGap?: "loose" | "tight";
};

/**
 * The layout of a dashboard zone card (Figma 01.1): title row, body, list
 * and footer, separated by lines. Side by side, the two zone cards are the
 * same height and the body spreads its parts to fill it, as Figma does.
 */
export function ZoneCard({
  title,
  tag,
  link,
  body,
  list,
  footer,
  bodyGap = "loose",
}: ZoneCardProps) {
  return (
    <Card asChild>
      <section className="flex flex-col" data-focus-home={title}>
        <div className="px-6 pt-6">
          <ZoneHeader title={title} tag={tag}>
            {link}
          </ZoneHeader>
        </div>
        <div
          className={cn(
            "flex flex-1 flex-col justify-between px-6 pt-7 pb-6",
            bodyGap === "loose" ? "gap-6" : "gap-5",
          )}
        >
          {body}
        </div>
        <div className="border-border border-t">{list}</div>
        <div className="border-border border-t px-6 pt-4 pb-5">{footer}</div>
      </section>
    </Card>
  );
}

/** The calm line at the right of a zone's buttons: "Restartable, snapshot first." */
export function ZoneReassurance({ children }: { children: ReactNode }) {
  return <p className="text-caption text-muted-foreground ml-auto text-right">{children}</p>;
}

/** The top of a zone's body: the finding's headline, one line of explanation, and its chips. */
export function ZoneFinding({
  headline,
  description,
  children,
}: {
  headline: string;
  description: string;
  /** The Meta Chips under the description. They wrap to a second row when they do not fit. */
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-title-lg text-foreground">{headline}</h3>
      <p className="text-muted-foreground text-sm">{description}</p>
      {children ? <div className="flex flex-wrap gap-1.5">{children}</div> : null}
    </div>
  );
}

/** The three figures of a zone, side by side in equal thirds. */
export function ZoneMetrics({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-3 gap-6">{children}</div>;
}
