import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** What kind of note this is. It decides the color of the box and its label. */
type CalloutTone = "warning" | "danger" | "info";

const toneClass: Record<CalloutTone, { fade: string; label: string }> = {
  /** Amber: something to check before acting. */
  warning: { fade: "fade-from-status-warning", label: "text-status-warning" },
  /** Red: something failed. */
  danger: { fade: "fade-from-status-danger", label: "text-status-danger" },
  /** Indigo: an explanation; nothing is wrong. */
  info: { fade: "fade-from-data-primary", label: "text-data-secondary" },
};

type CalloutProps = Omit<ComponentProps<"div">, "children" | "role"> & {
  /** "warning", "danger" or "info". */
  tone: CalloutTone;
  /**
   * The small caps line that names the note: "Check first", "Error",
   * "Forecast". It carries the meaning, so color is never the only signal.
   */
  label: string;
  /** The note itself, one or two plain sentences. */
  message: string;
};

/**
 * A short boxed note inside a panel or a card.
 *
 * The fill and the 1px outline both fade out from the left edge and are
 * mixed from the tone's token (see `fade-fill` and `fade-outline` in
 * utilities.css). The box fills the width it is given.
 *
 * Spacing: Figma's 1px outline takes room in the layout, and the outline
 * here does not, so the padding is the Figma padding plus 1px (13px above
 * and below, 15px at the sides).
 *
 * A danger callout is an alert: a screen reader reads it out as soon as it
 * appears, which is right for an error that follows an action. Warning and
 * info callouts are ordinary text, read in their place on the page.
 */
function Callout({ tone, label, message, className, ...props }: CalloutProps) {
  const { fade, label: labelClass } = toneClass[tone];

  return (
    <div
      data-slot="callout"
      data-tone={tone}
      role={tone === "danger" ? "alert" : undefined}
      className={cn(
        "fade-fill fade-outline flex flex-col gap-1 rounded-md px-3.75 py-3.25",
        fade,
        className,
      )}
      {...props}
    >
      <p data-slot="callout-label" className={cn("text-label-caps", labelClass)}>
        {label}
      </p>
      <p data-slot="callout-message" className="text-foreground text-sm">
        {message}
      </p>
    </div>
  );
}

export { Callout };
export type { CalloutProps, CalloutTone };
