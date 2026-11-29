import { useId, type ReactNode } from "react";

type PanelSectionProps = {
  heading: string;
  /** The short note on the right of the heading: "5 of 5 signals agree". */
  meta?: string;
  children: ReactNode;
};

/**
 * One section of the review panel's body (Figma 02.1): a line on top, 24px
 * of padding, the heading row (16/24 title, a caption note on the right)
 * and its content 14px below.
 */
export function PanelSection({ heading, meta, children }: PanelSectionProps) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="border-border-subtle flex flex-col gap-3.5 border-t p-6"
    >
      <div className="flex items-baseline gap-3">
        <h3 id={headingId} className="text-foreground text-base">
          {heading}
        </h3>
        <span className="min-w-0 flex-1" />
        {meta ? (
          <p className="text-caption text-muted-foreground whitespace-nowrap">{meta}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}
