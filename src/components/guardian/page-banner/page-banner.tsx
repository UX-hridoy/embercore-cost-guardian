import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/** What kind of page-wide state this is. It decides the color of the box and of the icon. */
type PageBannerTone = "warning" | "info" | "danger";

const toneClass: Record<PageBannerTone, { fade: string; icon: string }> = {
  /** Amber: something to know before acting, such as stale data. */
  warning: { fade: "fade-from-status-warning", icon: "text-status-warning" },
  /** Indigo: a state of the page; nothing is wrong. Paused, unsaved changes. */
  info: { fade: "fade-from-data-primary", icon: "text-data-secondary" },
  /** Red: something failed or went over a limit. */
  danger: { fade: "fade-from-status-danger", icon: "text-status-danger" },
};

/** How a screen reader learns about the banner. */
type PageBannerAnnounce = "polite" | "assertive" | "off";

const announceRole: Record<PageBannerAnnounce, "status" | "alert" | undefined> = {
  /** Read out when the screen reader next pauses (`role="status"`). */
  polite: "status",
  /** Read out at once, interrupting (`role="alert"`). */
  assertive: "alert",
  /** Not read out on its own; read in its place on the page. */
  off: undefined,
};

/** The one button at the right end of a banner. */
type PageBannerAction = {
  /** What the button does, in words: "Refresh", "Resume", "Show me". */
  label: string;
  /** Runs when the button is pressed. */
  onClick: () => void;
  /** Shows a spinner and blocks the button while the action runs. */
  loading?: boolean;
};

type PageBannerProps = Omit<ComponentProps<"div">, "children" | "role"> & {
  /** "warning", "info" or "danger". */
  tone: PageBannerTone;
  /**
   * The icon before the message, from lucide: `icon={Clock}` for stale
   * data, `icon={Pause}` for paused, `icon={CircleAlert}` for a problem.
   * It pictures the situation, so the caller chooses it. It is decoration:
   * the message must say the same thing in words.
   */
  icon: LucideIcon;
  /** The message, one plain sentence or two. It wraps when it is long. */
  message: string;
  /** The button at the right end. Always the primary (filled) button. Leave it out for a banner with nothing to do. */
  action?: PageBannerAction;
  /**
   * How a screen reader learns about the banner:
   * - "polite": read out when it appears, without interrupting
   * - "assertive": read out at once; only for something urgent
   * - "off": for a banner that is part of the page from the start
   *
   * Left out, a danger banner is "assertive" and the others are "polite".
   */
  announce?: PageBannerAnnounce;
};

/**
 * One slim line across the top of a page for a page-wide state: stale
 * data, Guardian paused, unsaved changes, over budget. It has an icon, a
 * message and at most one button, and fills the width it is given.
 *
 * The fill and the 1px outline fade out from the left edge and are mixed
 * from the tone's token (`fade-fill-strong` and `fade-outline` in
 * utilities.css), like a Callout with a slightly stronger fill.
 *
 * Spacing: Figma's 1px outline takes room in the layout, and the outline
 * here does not, so the padding is the Figma padding plus 1px (11px above,
 * below and on the right, 17px on the left).
 *
 * Color is never the only signal: the icon and the words carry the tone.
 */
function PageBanner({
  tone,
  icon,
  message,
  action,
  announce = tone === "danger" ? "assertive" : "polite",
  className,
  ...props
}: PageBannerProps) {
  const look = toneClass[tone];

  return (
    <div
      data-slot="page-banner"
      data-tone={tone}
      role={announceRole[announce]}
      className={cn(
        "fade-fill-strong fade-outline flex items-center gap-3 rounded-lg py-2.75 pr-2.75 pl-4.25",
        look.fade,
        className,
      )}
      {...props}
    >
      <Icon icon={icon} className={look.icon} />
      <p data-slot="page-banner-message" className="text-foreground min-w-0 flex-1 text-sm">
        {message}
      </p>
      {action ? (
        <Button size="sm" loading={action.loading} onClick={action.onClick}>
          {action.label}
        </Button>
      ) : null}
    </div>
  );
}

export { PageBanner };
export type { PageBannerAction, PageBannerAnnounce, PageBannerProps, PageBannerTone };
