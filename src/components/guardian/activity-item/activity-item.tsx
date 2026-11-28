import { Server, ShieldCheck, type LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/** Who did the thing: the agent, a person, or the platform itself. */
type ActivityActor = "guardian" | "person" | "system";

const actors: Record<
  Exclude<ActivityActor, "person">,
  { name: string; icon: LucideIcon; iconClass: string }
> = {
  /** Indigo shield: Guardian saw, proposed or did something. */
  guardian: { name: "Guardian", icon: ShieldCheck, iconClass: "text-data-primary" },
  /** Grey server: the platform confirmed something (billing stopped, a snapshot saved). */
  system: { name: "System", icon: Server, iconClass: "text-muted-foreground" },
};

/**
 * The list that holds Activity Items: an ordered list, newest first, one
 * per day on the Activity page. Every Activity Item must sit inside one.
 *
 * `role="list"` looks redundant on an `<ol>` but is needed: Safari stops
 * announcing a list as a list once its numbers are removed with CSS.
 */
function ActivityList({ className, ...props }: ComponentProps<"ol">) {
  return (
    <ol
      data-slot="activity-list"
      role="list"
      className={cn("flex flex-col", className)}
      {...props}
    />
  );
}

type ActivityItemProps = Omit<ComponentProps<"li">, "children"> & {
  /** The time as shown, already formatted: "08:15". */
  time: string;
  /**
   * The same moment for machines, with its date: "2026-11-24T08:15:00Z".
   * It goes in the `<time>` element's `dateTime`, so the entry keeps its
   * full date and time even though only the hour is shown.
   */
  dateTime: string;
  /** What happened: "Stopped 3 H100s in training-cluster-2". It wraps when it is long. */
  message: string;
  /** A quieter line with detail: "GPUs held for undo until 08:25". It wraps when it is long. */
  meta?: string;
  /** The money involved, already formatted: "−$8.97/hr", "$214.20 wasted". It never wraps. */
  amount?: string;
} & (
    | {
        /** "guardian" (the agent) or "system" (the platform). Drawn with an icon. */
        actor: "guardian" | "system";
        initials?: never;
        actorName?: never;
      }
    | {
        /** A person. Drawn with their initials instead of an icon. */
        actor: "person";
        /** The one or two letters in the badge: "SM". */
        initials: string;
        /**
         * The person's name, for screen readers: "Sam Mitchell". Leave it
         * out when the message already names them ("Sam approved…").
         */
        actorName?: string;
      }
  );

/**
 * One entry in the activity log: when, who, what happened, and the money
 * involved. Use it inside an `ActivityList`.
 *
 * The round badges of neighbouring entries are joined by a line. The last
 * entry in the list has no line; that is worked out from its position, so
 * there is nothing to set.
 *
 * Screen readers: the badge and the line are decoration. Who acted is
 * read in a word ahead of the message ("Guardian: Stopped 3 H100s…"),
 * because an icon or initials alone would not say it. The time is a
 * `<time>` element carrying the full date and time.
 */
function ActivityItem({
  time,
  dateTime,
  message,
  meta,
  amount,
  actor,
  initials,
  actorName,
  className,
  ...props
}: ActivityItemProps) {
  const spokenActor = actor === "person" ? actorName : actors[actor].name;

  return (
    <li
      data-slot="activity-item"
      data-actor={actor}
      className={cn("group/activity flex gap-4", className)}
      {...props}
    >
      <time
        data-slot="activity-time"
        dateTime={dateTime}
        className="text-mono-sm text-muted-foreground w-11 shrink-0 pt-1"
      >
        {time}
      </time>
      <span
        data-slot="activity-rail"
        aria-hidden="true"
        className="flex shrink-0 flex-col items-center"
      >
        <span
          data-slot="activity-badge"
          className="border-border-subtle bg-surface-sunken text-foreground flex size-7 shrink-0 items-center justify-center rounded-full border text-xs"
        >
          {actor === "person" ? (
            initials
          ) : (
            <Icon icon={actors[actor].icon} className={cn("size-3.5", actors[actor].iconClass)} />
          )}
        </span>
        <span
          data-slot="activity-connector"
          className="bg-border-subtle w-px flex-1 group-last/activity:hidden"
        />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-1 pb-5">
        <p data-slot="activity-message" className="text-foreground text-sm">
          {spokenActor ? <span className="sr-only">{`${spokenActor}: `}</span> : null}
          {message}
        </p>
        {meta ? (
          <p data-slot="activity-meta" className="text-caption text-muted-foreground">
            {meta}
          </p>
        ) : null}
      </div>
      {amount ? (
        <span
          data-slot="activity-amount"
          className="text-mono-sm text-foreground shrink-0 pt-1 whitespace-nowrap"
        >
          {amount}
        </span>
      ) : null}
    </li>
  );
}

export { ActivityItem, ActivityList };
export type { ActivityActor, ActivityItemProps };
