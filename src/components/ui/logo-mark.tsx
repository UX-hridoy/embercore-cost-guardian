import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

type LogoMarkProps = Omit<ComponentProps<"svg">, "children" | "viewBox">;

/**
 * The Embercore logo mark: a ring with an ember core, drawn from the Figma
 * vector on screen 01.1 (node `28044:23132`) on its 20 × 20 grid.
 *
 * - Ring: radius 6.65 with a 1.7 stroke, in `sidebar-foreground`.
 * - Core: radius 2.6, in `money-wasted`, the token Figma binds it to.
 *
 * It is 20px by default; set another size with a `size-*` class and the
 * whole mark, stroke included, scales with it.
 *
 * It is hidden from screen readers, because the word "Embercore" beside
 * it already names the brand.
 */
function LogoMark({ className, ...props }: LogoMarkProps) {
  return (
    <svg
      data-slot="logo-mark"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={cn("size-5 shrink-0", className)}
      {...props}
    >
      <circle cx="10" cy="10" r="6.65" strokeWidth="1.7" className="stroke-sidebar-foreground" />
      <circle cx="10" cy="10" r="2.6" className="fill-money-wasted" />
    </svg>
  );
}

export { LogoMark };
