import type { LucideIcon, LucideProps } from "lucide-react";

import { cn } from "@/lib/utils";

type IconProps = Omit<LucideProps, "ref"> & {
  /** The lucide icon to draw, for example `icon={Flame}`. */
  icon: LucideIcon;
  /**
   * A name for screen readers. Leave it out when the icon is decoration
   * beside text that already says the same thing; it is then hidden from
   * screen readers.
   */
  label?: string;
};

/**
 * The one way icons are drawn in Embercore.
 *
 * It fixes the stroke weight at 1.5, the product's icon weight, so no
 * single icon can drift. Size comes from a `size-*` class and defaults to
 * 16px; color follows the surrounding text.
 */
export function Icon({ icon: LucideGlyph, label, className, ...props }: IconProps) {
  return (
    <LucideGlyph
      strokeWidth={1.5}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
      className={cn("size-4 shrink-0", className)}
      {...props}
    />
  );
}
