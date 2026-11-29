"use client";

import { CircleCheck, Info, LoaderCircle, OctagonX, TriangleAlert } from "lucide-react";
import type { CSSProperties } from "react";
import { Toaster as SonnerToaster, toast, type ToasterProps } from "sonner";

import { buttonVariants } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/**
 * The toast width on the screens (02.4, 04.3): 440px. Sonner reads its
 * width from this CSS variable, set on the `Toaster`; it is the library's
 * documented way to change it.
 */
const toasterStyle = { "--width": "27.5rem" } as CSSProperties;

/**
 * The look of every toast, mirroring the Figma Toast surface: the
 * `secondary` fill with the soft glow at the top, the indigo
 * `primary-border` outline, 10px corners, the overlay shadow and 16px of
 * padding. Sonner's own look is switched off (`unstyled`) so only these
 * token classes apply.
 *
 * A class ending in `!` is marked important. Sonner still ships two rules
 * of its own that would otherwise win: a focus style that replaces the
 * shadow, and a grey for the description in its dark theme.
 */
const toastClassNames = {
  toast: cn(
    "border-primary-border bg-secondary overlay-surface-glow text-secondary-foreground shadow-overlay flex w-(--width) items-center gap-3 rounded-lg border p-4 font-sans",
    "focus-visible:ring-ring/55! focus-visible:ring-focus!",
  ),
  icon: "flex shrink-0 items-center justify-center",
  content: "flex min-w-0 flex-1 flex-col gap-0.5",
  title: "text-sm font-medium",
  description: "text-caption text-muted-foreground!",
  actionButton: cn(buttonVariants({ variant: "outline", size: "sm" }), "shrink-0"),
};

/** Status icons from our icon set, replacing Sonner's own drawings. */
const toastIcons = {
  success: <Icon icon={CircleCheck} className="text-status-success" />,
  info: <Icon icon={Info} className="text-muted-foreground" />,
  warning: <Icon icon={TriangleAlert} className="text-status-warning" />,
  error: <Icon icon={OctagonX} className="text-status-danger" />,
  loading: (
    <Icon
      icon={LoaderCircle}
      className="text-muted-foreground animate-spin motion-reduce:animate-none"
    />
  ),
};

type EmbercoreToasterProps = Omit<ToasterProps, "theme" | "toastOptions" | "icons" | "richColors">;

/**
 * The place where toasts appear. Mount it once, in the app layout; then
 * call `toast("3 H100s stopped", { description, action })` from anywhere.
 *
 * Defaults follow the Figma Toast and its notes:
 * - `position`: "bottom-right", 24px from both edges (`offset`).
 * - `visibleToasts`: 1. One toast at a time; a new one replaces the old.
 * - `duration`: 5000. A toast leaves after about 5 seconds. Pass
 *   `duration: Infinity` to a single toast to keep it until dismissed.
 *
 * The product is dark only, so the dark theme is set here directly.
 *
 * Accessibility: the region is announced politely (`aria-live="polite"`),
 * so a toast never interrupts what a screen reader is saying. Alt+T moves
 * focus to the toasts; an action button such as "Undo" is a real button
 * reached with Tab. Sonner switches its slide and fade off under
 * `prefers-reduced-motion`.
 */
function Toaster({
  position = "bottom-right",
  offset = 24,
  visibleToasts = 1,
  duration = 5000,
  ...props
}: EmbercoreToasterProps) {
  return (
    <SonnerToaster
      theme="dark"
      position={position}
      offset={offset}
      visibleToasts={visibleToasts}
      duration={duration}
      style={toasterStyle}
      icons={toastIcons}
      toastOptions={{ unstyled: true, classNames: toastClassNames }}
      {...props}
    />
  );
}

export { toast, Toaster };
