"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { Suspense, useId, useState, type ComponentProps } from "react";

import { ActivityList } from "@/components/guardian/activity-item/activity-item";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

import { LogRow } from "../activity/parts/log-row";
import { BrowserOnly } from "../shared/browser-only";
import { useActivity } from "../shared/queries/use-activity";
import { useNow } from "../shared/use-now";
import { ACTIVITY_PATH } from "./nav-items";
import {
  bellLabel,
  notificationEvents,
  notificationItems,
  unreadCount,
} from "./notifications-model";

/** Enough rows to cover a busy day; the popover keeps the last day's. */
const RECENT = { limit: 50 };

/** The bell as a plain button, before the browser has the data. */
function BellButton(props: ComponentProps<typeof Button>) {
  return (
    <Button variant="outline" size="icon" className="size-8" {...props}>
      <Icon icon={Bell} />
    </Button>
  );
}

/**
 * The sidebar's bell and its Notifications popover (board 06.1): the last
 * day's activity by Guardian and people, newest first, "Mark all read",
 * and a link to the whole log. Opening the popover marks what it shows as
 * read; the bell's name says how many are unread.
 */
export function Notifications() {
  return (
    <Suspense fallback={<BellButton aria-label="Notifications" disabled />}>
      <BrowserOnly>
        <NotificationsPopover />
      </BrowserOnly>
    </Suspense>
  );
}

function NotificationsPopover() {
  const titleId = useId();
  const now = useNow();
  const recent = useActivity(RECENT);
  const [seenAt, setSeenAt] = useState<number | null>(null);
  const events = notificationEvents(recent.data ?? [], now);
  const unread = unreadCount(events, seenAt);
  const items = notificationItems(events, now);

  return (
    <Popover onOpenChange={(open) => (open ? undefined : setSeenAt(now))}>
      <PopoverTrigger asChild>
        <BellButton aria-label={bellLabel(unread)} />
      </PopoverTrigger>
      <PopoverContent aria-labelledby={titleId} className="w-100 p-0">
        <div className="flex items-center gap-2 px-4 pt-4 pb-3">
          <h2 id={titleId} className="text-foreground min-w-0 flex-1 text-sm font-medium">
            Notifications
          </h2>
          <Button
            variant="link"
            disabled={unread === 0}
            onClick={() => setSeenAt(now)}
            /* 06.1 draws it as quiet text, not a link color: the header's one action. */
            className="text-caption text-muted-foreground hover:text-foreground h-auto p-0"
          >
            Mark all read
          </Button>
        </div>
        {recent.isError ? (
          <p role="alert" className="text-muted-foreground px-4 pb-4 text-sm">
            Couldn’t load notifications. The full log is in Activity.
          </p>
        ) : items.length ? (
          <ActivityList aria-label="Latest activity" bleed={4} className="px-4">
            {items.map((item) => (
              <LogRow key={item.id} item={item} />
            ))}
          </ActivityList>
        ) : (
          <p className="text-muted-foreground px-4 pb-4 text-sm">
            {recent.isPending ? "Loading…" : "Nothing in the last day."}
          </p>
        )}
        <div className="border-border-subtle flex justify-center border-t p-2">
          <Button asChild variant="ghost" size="sm">
            <Link href={ACTIVITY_PATH}>View all activity</Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
