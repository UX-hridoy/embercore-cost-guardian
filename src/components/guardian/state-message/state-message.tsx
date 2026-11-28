import { CloudOff, ShieldCheck, type LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/** What kind of message this is. It decides the color of the icon badge and the icon it starts with. */
type StateMessageTone = "neutral" | "danger";

const toneLook: Record<StateMessageTone, { badge: string; icon: LucideIcon }> = {
  /** Grey shield: nothing to show, and nothing is wrong. Empty and first-use states. */
  neutral: {
    badge: "border-border-subtle bg-surface-sunken text-muted-foreground",
    icon: ShieldCheck,
  },
  /** Red crossed cloud: the area could not be loaded. */
  danger: {
    badge: "border-status-danger-border bg-status-danger-subtle text-status-danger",
    icon: CloudOff,
  },
};

/** The one button under a State Message. */
type StateMessageAction = {
  /** What the button does, in words: "Try again", "Clear filters". */
  label: string;
  /** Runs when the button is pressed. */
  onClick: () => void;
  /** Shows a spinner and blocks the button while the action runs. */
  loading?: boolean;
};

type StateMessageProps = Omit<ComponentProps<"div">, "children" | "title"> & {
  /** "neutral" (default) for an empty or first-use area, "danger" for one that failed to load. */
  tone?: StateMessageTone;
  /**
   * The icon in the round badge, from lucide. Left out, it is the shield
   * for "neutral" and the crossed cloud for "danger", as in Figma. It is
   * decoration: the title says what happened.
   */
  icon?: LucideIcon;
  /** One short line that says what happened: "Nothing needs you", "Couldn’t load Cost Guardian". */
  title: string;
  /** One line that explains, or says what to do next. It wraps when it is long. */
  detail: string;
  /**
   * Which heading the title is, 2 to 6. It changes the page outline that
   * screen readers navigate by, never the look. 3 (default) is right
   * inside a card or a table that sits under a section heading; use 2 when
   * the message is the whole page.
   */
  level?: 2 | 3 | 4 | 5 | 6;
  /** The button under the message. Always the primary (filled) button. Leave it out when there is nothing to do. */
  action?: StateMessageAction;
};

/**
 * A centered message for an area with nothing to show: an empty list, a
 * first use, or a failed load. An icon badge, one title, one line and at
 * most one button.
 *
 * It fills the width and height it is given and keeps its content in the
 * middle, with 56px of room above and below. Put it in a card, in a
 * table's `TableEmpty`, or alone on a page.
 *
 * Rule from the design: on a load error, show no numbers at all. Never
 * leave old figures on screen as if they were fresh.
 *
 * The title is a real heading, so the state appears in the page outline.
 * This component does not announce itself; when it replaces content after
 * the page has loaded, the area that shows it should be a live region.
 */
function StateMessage({
  tone = "neutral",
  icon,
  title,
  detail,
  level = 3,
  action,
  className,
  ...props
}: StateMessageProps) {
  const look = toneLook[tone];
  const Heading = `h${level}` as const;

  return (
    <div
      data-slot="state-message"
      data-tone={tone}
      className={cn(
        "flex size-full flex-col items-center justify-center py-14 text-center",
        className,
      )}
      {...props}
    >
      <span
        data-slot="state-message-icon"
        aria-hidden="true"
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full border",
          look.badge,
        )}
      >
        <Icon icon={icon ?? look.icon} className="size-4.5" />
      </span>
      <Heading data-slot="state-message-title" className="text-title-md text-foreground mt-4.5">
        {title}
      </Heading>
      <p data-slot="state-message-detail" className="text-muted-foreground mt-1.5 text-sm">
        {detail}
      </p>
      {action ? (
        <Button className="mt-6" loading={action.loading} onClick={action.onClick}>
          {action.label}
        </Button>
      ) : null}
    </div>
  );
}

export { StateMessage };
export type { StateMessageAction, StateMessageProps, StateMessageTone };
