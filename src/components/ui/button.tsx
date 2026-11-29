import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import { Slot } from "radix-ui";
import type { ComponentProps, MouseEvent } from "react";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/**
 * Class names for every look a button can have, mirroring the Figma Button
 * (Variant × Size). `cva` picks the right set from the props.
 *
 * States:
 * - hover: the fill darkens slightly (a 10% or 20% overlay of the page color)
 * - focus: a 3px ring; filled buttons drop their glow and keep the inner rim
 * - disabled and loading: half opacity, not clickable. A disabled button
 *   is natively `disabled`; a loading one only says so with `aria-disabled`,
 *   so it keeps keyboard focus while the work runs (see `Button`).
 */
const buttonVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg text-sm font-medium whitespace-nowrap",
    "transition-[background-color,border-color,box-shadow,color] outline-none",
    "focus-visible:ring-ring/55 focus-visible:ring-focus",
    "disabled:pointer-events-none disabled:opacity-50",
    "aria-disabled:pointer-events-none aria-disabled:opacity-50",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        /** The main action. One per view. */
        default: [
          "bg-brand-gradient text-primary-foreground shadow-glow-primary inset-shadow-raised",
          "hover:bg-brand-gradient-hover focus-visible:shadow-none",
          "[&:disabled:not([data-loading])]:shadow-none",
        ],
        /** A supporting action on a filled surface. */
        secondary: [
          "bg-secondary text-secondary-foreground inset-shadow-raised-soft",
          "hover:overlay-scrim-20",
        ],
        /** A supporting action, the most common second button. */
        outline: [
          "border-input bg-input/30 text-foreground border shadow-xs",
          "hover:bg-input/50 hover:text-accent-foreground focus-visible:border-ring",
        ],
        /** The quietest action: no fill until hovered. */
        ghost: "text-foreground hover:bg-accent hover:text-accent-foreground",
        /** Looks like a text link. */
        link: "text-link underline-offset-4 hover:underline",
        /** An action that removes or risks something. */
        destructive: [
          "bg-destructive/60 text-destructive-foreground shadow-glow-destructive inset-shadow-raised",
          "hover:bg-destructive/90 hover:overlay-scrim-10",
          "focus-visible:ring-destructive/40 focus-visible:shadow-none",
          "[&:disabled:not([data-loading])]:shadow-none",
        ],
      },
      size: {
        default: "h-9 px-4",
        sm: "h-8 px-3 text-xs",
        lg: "h-10 px-8",
        /** A square button holding only an icon. Give it an `aria-label`. */
        icon: "size-9",
      },
    },
    /*
     * Figma draws the outline's 1px stroke inside the shape; CSS adds a
     * border outside the padding. So the outline variant gets 1px less
     * side padding, which keeps it the same width as every other variant.
     */
    compoundVariants: [
      { variant: "outline", size: "default", className: "px-3.75" },
      { variant: "outline", size: "sm", className: "px-2.75" },
      { variant: "outline", size: "lg", className: "px-7.75" },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /**
     * Shows a spinner before the label and ignores presses while work is in
     * progress. The button keeps keyboard focus (it is `aria-disabled`, not
     * natively `disabled`). The label should say what is happening, for
     * example "Stopping".
     */
    loading?: boolean;
    /**
     * Render the button's look on the child element instead of a
     * `<button>`, for example on a link. `loading` is ignored in this mode.
     */
    asChild?: boolean;
  };

function Button({
  className,
  variant = "default",
  size = "default",
  loading = false,
  asChild = false,
  disabled,
  onClick,
  "aria-disabled": ariaDisabled,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);

  if (asChild) {
    return (
      <Slot.Root
        data-slot="button"
        data-variant={variant}
        data-size={size}
        className={classes}
        onClick={onClick}
        aria-disabled={ariaDisabled}
        {...props}
      >
        {children}
      </Slot.Root>
    );
  }

  /*
   * A loading button is not natively `disabled`: the browser drops focus
   * from a button the moment it turns `disabled`, so a keyboard user who
   * pressed it would land back at the top of the page (WCAG 2.4.3). It
   * stays focusable, says it is off and busy, and ignores presses. Enter,
   * Space and a form's implicit submit all arrive as a click, so cancelling
   * the click blocks every one of them, form submission included.
   */
  const blocked = loading && !disabled;

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (blocked) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  }

  return (
    <button
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-loading={loading ? "" : undefined}
      aria-busy={loading || undefined}
      aria-disabled={blocked || ariaDisabled}
      disabled={disabled}
      className={classes}
      onClick={handleClick}
      {...props}
    >
      {loading ? (
        <Icon icon={LoaderCircle} className="animate-spin motion-reduce:animate-none" />
      ) : null}
      {children}
    </button>
  );
}

export { Button, buttonVariants };
export type { ButtonProps };
