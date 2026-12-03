import { Slot } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Which surface the card is made of. It decides fill, outline and glow together. */
type CardSurface = "card" | "sunken" | "well";

const surfaceClass: Record<CardSurface, string> = {
  /**
   * The raised card of every page: the plain `card` fill and the `border`
   * outline, with no glow. The owner removed the glow at the top edge on
   * 2026-12-03 so the cards read flat and calm; the side panel and the
   * toast keep theirs. Zone cards, the Guardrails cards, the Activity
   * timeline.
   */
  card: "border-border bg-card",
  /**
   * The darker card of the overview row: the `surface-sunken` fill with a
   * fainter glow near its middle and the softer `border-subtle` outline.
   * Used by Stat Card.
   */
  sunken: "border-border-subtle bg-surface-sunken overlay-sunken-glow",
  /**
   * A plain well set into a panel: the `surface-sunken` fill and the softer
   * outline, with no glow and no shadow, because it sits inside a surface
   * instead of floating over the page. Used by Metric Strip.
   */
  well: "border-border-subtle bg-surface-sunken shadow-none",
};

type CardProps = ComponentProps<"div"> & {
  /**
   * "card" (default) for a card on the page, "sunken" for the darker Stat
   * Card surface, "well" for a flat well inside a panel.
   */
  surface?: CardSurface;
  /**
   * Put the card's look on the child element instead of a `<div>`. Use it
   * when the card should be a landmark or a list item:
   * `<Card asChild><section aria-labelledby="idle-title">…</section></Card>`.
   */
  asChild?: boolean;
};

/**
 * The card surface: fill, glow where the surface has one, 1px outline, 16px corners and the card
 * shadow. In Figma this is a recipe repeated on every card, not a
 * component; here it is written once.
 *
 * It is the surface only. It has no padding and no layout, because the
 * cards on the screens differ: a zone card is a header, a body, a list and
 * a footer that each bring their own padding. Add padding with a class
 * when the content needs it.
 *
 * Content is clipped to the rounded corners, as in Figma, so a list row
 * or a texture can run to the very edge.
 *
 * Spacing: in Figma the 1px outline takes room in the layout, and a CSS
 * border does the same. So padding inside a card is the Figma padding as
 * it stands, with nothing subtracted.
 */
function Card({ surface = "card", asChild = false, className, ...props }: CardProps) {
  const Component = asChild ? Slot.Root : "div";

  return (
    <Component
      data-slot="card"
      data-surface={surface}
      className={cn(
        "text-card-foreground shadow-card overflow-hidden rounded-xl border",
        surfaceClass[surface],
        className,
      )}
      {...props}
    />
  );
}

export { Card };
export type { CardProps, CardSurface };
