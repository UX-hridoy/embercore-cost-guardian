import { Slot } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

type ZoneHeaderProps = Omit<ComponentProps<"div">, "title"> & {
  /** The name of the zone: "Idle Watchdog", "Spend Guardrails". */
  title: string;
  /** The small caps word after the title that says what the zone looks at: "Now" or "Future". */
  tag?: string;
  /**
   * Which heading the title is, 2 to 6. It changes the page outline that
   * screen readers navigate by, never the look. 2 (default) is right on
   * the dashboard, where the page title is the only heading above it.
   */
  level?: 2 | 3 | 4 | 5 | 6;
  /**
   * What sits at the right end: usually one `ZoneHeaderLink`. A kit
   * `Button` or `ToggleGroup` also fits here.
   */
  children?: ReactNode;
};

/**
 * The title row of a zone card: the title, a small tag, and an optional
 * action at the right end. Everything sits on the title's baseline.
 *
 * The title is a real heading, so the zone appears in the page outline.
 * The tag sits beside the heading, not inside it, so the heading reads as
 * just the zone's name.
 */
function ZoneHeader({ title, tag, level = 2, className, children, ...props }: ZoneHeaderProps) {
  const Heading = `h${level}` as const;

  return (
    <div
      data-slot="zone-header"
      className={cn("flex items-baseline justify-between gap-3", className)}
      {...props}
    >
      <div className="flex min-w-0 items-baseline gap-3">
        <Heading data-slot="zone-header-title" className="text-title-md text-foreground">
          {title}
        </Heading>
        {tag ? (
          <span data-slot="zone-header-tag" className="text-label-caps text-muted-foreground">
            {tag}
          </span>
        ) : null}
      </div>
      {children}
    </div>
  );
}

type ZoneHeaderLinkProps = ComponentProps<"a"> & {
  /**
   * Put the link's look on the child element instead of an `<a>`. Use it
   * with the framework's own link: `<ZoneHeaderLink asChild><Link
   * href="/instances">All instances</Link></ZoneHeaderLink>`.
   */
  asChild?: boolean;
};

/**
 * The quiet text link at the right end of a Zone Header: "All instances",
 * "Edit guardrails". A real link, because it goes to another page.
 *
 * States: on hover the text brightens to the main text color; on keyboard
 * focus it gets the kit's 3px ring.
 */
function ZoneHeaderLink({ asChild = false, className, ...props }: ZoneHeaderLinkProps) {
  const Component = asChild ? Slot.Root : "a";

  return (
    <Component
      data-slot="zone-header-link"
      className={cn(
        "text-caption text-muted-foreground shrink-0 rounded-xs whitespace-nowrap transition-colors outline-none",
        "hover:text-foreground focus-visible:ring-ring/55 focus-visible:ring-focus",
        className,
      )}
      {...props}
    />
  );
}

export { ZoneHeader, ZoneHeaderLink };
export type { ZoneHeaderLinkProps, ZoneHeaderProps };
