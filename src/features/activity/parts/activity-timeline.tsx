"use client";

import { ActivityList } from "@/components/guardian/activity-item/activity-item";
import { Card } from "@/components/guardian/card/card";
import { Skeleton } from "@/components/guardian/skeleton/skeleton";
import { StateMessage } from "@/components/guardian/state-message/state-message";
import { Button } from "@/components/ui/button";

import type { ActivityFilter } from "@/api";

import { useActivityLog } from "../../shared/queries/use-activity-log";
import { isDefault, type ActivityFilters } from "../model/filters";
import { emptyMessage, logDays } from "../model/log-view";
import { LogRow } from "./log-row";

type ActivityTimelineProps = {
  filters: ActivityFilters;
  apiFilter: Omit<ActivityFilter, "before" | "limit">;
  /** Today, on the data layer's clock: the first day reads "Today · Mon 24 Nov". */
  now: number;
  onClearFilters: () => void;
};

/**
 * The log card of the Activity page (Figma 05.1): one list per day, newest
 * first, each under its day, then "Load older" while there is more. When
 * the filters match nothing it shows 05.2's message with "Clear filters";
 * while loading, skeleton rows; if the log cannot be read, the error with
 * Try again (no rows are shown that could be out of date).
 */
export function ActivityTimeline({
  filters,
  apiFilter,
  now,
  onClearFilters,
}: ActivityTimelineProps) {
  const log = useActivityLog(apiFilter);
  const events = log.data?.pages.flatMap((page) => page.events) ?? [];

  if (log.isPending) {
    return (
      <Card className="flex flex-col gap-6 px-6 pt-5 pb-6">
        <p role="status" className="sr-only">
          Loading the activity log
        </p>
        <Skeleton className="h-4 w-36" />
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="flex items-start gap-4">
            <Skeleton className="h-5 w-11" />
            <Skeleton shape="circle" className="size-7" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-5 w-72" />
              <Skeleton className="h-4 w-44" />
            </div>
          </div>
        ))}
      </Card>
    );
  }

  if (log.isError && !events.length) {
    return (
      <Card role="alert" className="flex min-h-104.75 items-center justify-center px-6 pt-2 pb-4">
        <StateMessage
          tone="danger"
          title="Couldn’t load the activity log"
          detail="No rows are shown, because they could be out of date."
          action={{
            label: "Try again",
            onClick: () => void log.refetch(),
            loading: log.isFetching,
          }}
          className="w-120"
        />
      </Card>
    );
  }

  if (!events.length) {
    const empty = emptyMessage(filters);
    return (
      <Card className="flex min-h-104.75 items-center justify-center px-6 pt-2 pb-4">
        <StateMessage
          title={empty.title}
          detail={empty.detail}
          action={
            isDefault(filters) ? undefined : { label: "Clear filters", onClick: onClearFilters }
          }
          className="w-120"
        />
      </Card>
    );
  }

  return (
    <Card asChild>
      <section aria-label="Activity log" className="flex flex-col pt-2 pb-4">
        {logDays(events, now).map((day) => (
          <div key={day.date} className="flex flex-col">
            <h3 className="text-label-caps text-muted-foreground px-6 pt-5 pb-4">
              <time dateTime={day.date}>{day.label}</time>
            </h3>
            <ActivityList bleed={6} className="px-6">
              {day.items.map((item) => (
                <LogRow key={item.id} item={item} />
              ))}
            </ActivityList>
          </div>
        ))}
        {log.hasNextPage ? (
          <div className="flex justify-center pt-2">
            <Button
              variant="ghost"
              loading={log.isFetchingNextPage}
              onClick={() => void log.fetchNextPage()}
            >
              Load older
            </Button>
          </div>
        ) : null}
      </section>
    </Card>
  );
}
