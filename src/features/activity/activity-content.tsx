"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useId } from "react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { useNow } from "../shared/use-now";
import {
  DEFAULT_FILTERS,
  apiFilter,
  filtersFromParams,
  filtersHref,
  WHO_TABS,
  type ActivityFilters,
  type WhoFilter,
} from "./model/filters";
import { ActivityTimeline } from "./parts/activity-timeline";
import { ActivityToolbarActions } from "./parts/activity-toolbar";
import { SummaryCard } from "./parts/summary-card";

const DAY = 86_400_000;

/**
 * The Activity page with its filters (Figma 05.1, 05.2): the heading, the
 * tabs (who acted) and the period, the day-grouped log and the "This
 * month" card. The filters live in the address, so a filtered log can be
 * linked; the log and the card load on their own, so one failing never
 * hides the other.
 */
export function ActivityContent() {
  const headingId = useId();
  const router = useRouter();
  const searchParams = useSearchParams();
  const filters = filtersFromParams(searchParams);
  // Whole days: the filter stays the same all day, so the log is not fetched again each second.
  const today = Math.floor(useNow() / DAY) * DAY;
  // The view as the API reads it, shared by the log and Export so both show the same rows.
  const view = apiFilter(filters, today);

  const go = (next: ActivityFilters) =>
    router.push(filtersHref(new URLSearchParams(searchParams.toString()), next), {
      scroll: false,
    });

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h2 id={headingId} className="text-title-lg text-foreground">
          Activity
        </h2>
        <p className="text-muted-foreground text-sm">
          Everything Guardian saw, proposed and did, and who approved it.
        </p>
      </div>
      <Tabs
        value={filters.who}
        onValueChange={(who) => go({ ...filters, who: who as WhoFilter })}
        className="flex flex-col gap-6"
      >
        <div className="flex items-center gap-2">
          <TabsList aria-label="Who acted">
            {WHO_TABS.map(({ value, label }) => (
              <TabsTrigger key={value} value={value}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          <span className="min-w-0 flex-1" />
          <ActivityToolbarActions
            filters={filters}
            apiFilter={view}
            onPeriodChange={(period) => go({ ...filters, period })}
          />
        </div>
        <div className="flex items-start gap-4">
          {WHO_TABS.map(({ value }) => (
            <TabsContent key={value} value={value} className="min-w-0 flex-1">
              {value === filters.who ? (
                <ActivityTimeline
                  filters={filters}
                  apiFilter={view}
                  now={today}
                  onClearFilters={() => go(DEFAULT_FILTERS)}
                />
              ) : null}
            </TabsContent>
          ))}
          <SummaryCard />
        </div>
      </Tabs>
    </section>
  );
}
