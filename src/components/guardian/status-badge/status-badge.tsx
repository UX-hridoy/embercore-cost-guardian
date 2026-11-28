import {
  Check,
  Flame,
  LoaderCircle,
  Minus,
  RotateCcw,
  ShieldCheck,
  TriangleAlert,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { ComponentProps } from "react";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/** The kind of moment a side panel is about. */
type StatusBadgeTone =
  "waste" | "budget" | "progress" | "done" | "failed" | "cancelled" | "undo" | "info";

/** The indigo look shared by the four tones that are neither good nor bad. */
const brandLook = "border-primary-border bg-primary-subtle text-data-secondary";

const tones: Record<StatusBadgeTone, { icon: LucideIcon; look: string; iconClass?: string }> = {
  /** Ember flame: an idle resource is wasting money. */
  waste: {
    icon: Flame,
    look: "border-money-wasted-border bg-money-wasted-subtle text-money-wasted",
  },
  /** Indigo wallet: a budget finding. */
  budget: { icon: Wallet, look: brandLook },
  /** Indigo spinner: an action is running. It turns, unless motion is reduced. */
  progress: {
    icon: LoaderCircle,
    look: brandLook,
    iconClass: "animate-spin motion-reduce:animate-none",
  },
  /** Mint check: the action finished. */
  done: {
    icon: Check,
    look: "border-status-success-border bg-status-success-subtle text-status-success",
  },
  /** Red alert: the action failed. */
  failed: {
    icon: TriangleAlert,
    look: "border-status-danger-border bg-status-danger-subtle text-status-danger",
  },
  /** Amber minus: the action was cancelled and nothing changed. */
  cancelled: {
    icon: Minus,
    look: "border-status-warning-border bg-status-warning-subtle text-status-warning",
  },
  /** Indigo arrow: an action is being, or was, undone. */
  undo: { icon: RotateCcw, look: brandLook },
  /** Indigo shield: information only, nothing is proposed. */
  info: { icon: ShieldCheck, look: brandLook },
};

type StatusBadgeProps = Omit<ComponentProps<"span">, "children"> & {
  /**
   * "waste", "budget", "progress", "done", "failed", "cancelled", "undo" or
   * "info". It picks the icon and the color together.
   */
  tone: StatusBadgeTone;
};

/**
 * The 40px mark at the top of a side panel. Its icon and color say what
 * kind of moment this is.
 *
 * It is decoration and hidden from screen readers: always place it beside
 * the eyebrow text that says the same thing in words ("Idle Watchdog ·
 * Finding"). It has no label of its own on purpose.
 */
function StatusBadge({ tone, className, ...props }: StatusBadgeProps) {
  const { icon, look, iconClass } = tones[tone];

  return (
    <span
      data-slot="status-badge"
      data-tone={tone}
      aria-hidden="true"
      className={cn(
        "rounded-status-badge inline-flex size-10 shrink-0 items-center justify-center border",
        look,
        className,
      )}
      {...props}
    >
      <Icon icon={icon} className={cn("size-5", iconClass)} />
    </span>
  );
}

export { StatusBadge };
export type { StatusBadgeProps, StatusBadgeTone };
