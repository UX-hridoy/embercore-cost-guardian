import type { LucideIcon } from "lucide-react";
import { useId, type ReactNode } from "react";

import { Card } from "@/components/guardian/card/card";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

type SettingsCardProps = {
  /** The icon in the tile before the title: `Wallet`, `ShieldCheck`, `Gauge`, `Lock`. */
  icon: LucideIcon;
  /** "Budget", "What Guardian may do". A heading, so the card is in the page outline. */
  title: string;
  /** The quiet note at the right of the title row: "Per action". */
  meta: string;
  /** The body's padding: "rows" (Setting Rows, 8px top and bottom) or "split" (the Budget card). */
  body?: "rows" | "split";
  className?: string;
  children: ReactNode;
};

/**
 * One card of the Guardrails page (Figma 04.1): a title row with its icon
 * tile and note, then the body. A section named by its title. The icon is
 * decoration; the title says the same.
 */
export function SettingsCard({
  icon,
  title,
  meta,
  body = "rows",
  className,
  children,
}: SettingsCardProps) {
  const headingId = useId();
  return (
    <Card asChild>
      <section aria-labelledby={headingId} className={cn("flex flex-col", className)}>
        <div className="flex items-center gap-3 px-6 pt-6">
          <span
            aria-hidden="true"
            className="border-border-subtle bg-surface-sunken text-foreground flex size-8 shrink-0 items-center justify-center rounded-md border"
          >
            <Icon icon={icon} className="size-3.75" />
          </span>
          <h3 id={headingId} className="text-title-md text-foreground min-w-0 flex-1">
            {title}
          </h3>
          <p className="text-caption text-muted-foreground shrink-0">{meta}</p>
        </div>
        <div
          className={cn(
            "flex px-6",
            body === "rows" ? "flex-col py-2" : "items-start gap-10 pt-5 pb-4",
          )}
        >
          {children}
        </div>
      </section>
    </Card>
  );
}
