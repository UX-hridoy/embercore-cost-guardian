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
 * It fixes the stroke weight at 1.5px, the product's icon weight, so no
 * single icon can drift. Size comes from a `size-*` class and defaults to
 * 16px; color follows the surrounding text.
 *
 * Lucide draws every icon on a 24px grid and scales it down, which would
 * thin a 1.5 stroke to 1px at 16px. `vector-effect: non-scaling-stroke`
 * keeps the line 1.5px on screen at any icon size, as Figma draws it.
 */
export function Icon({ icon: LucideGlyph, label, className, ...props }: IconProps) {
  return (
    <LucideGlyph
      strokeWidth={1.5}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
      className={cn("size-4 shrink-0 *:[vector-effect:non-scaling-stroke]", className)}
      {...props}
    />
  );
}
