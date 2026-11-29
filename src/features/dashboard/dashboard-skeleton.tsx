"use client";

import { useId } from "react";

import { Card } from "@/components/guardian/card/card";
import { Skeleton } from "@/components/guardian/skeleton/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { FindingsHeading } from "./findings/findings-section";
import { FindingsToolbarActions } from "./findings/findings-toolbar";
import { OverviewHeader } from "./overview/overview-header";

/** One loading Overview card: the icon, the figure, the caption and the meter. */
function StatCardSkeleton() {
  return (
    <Card surface="well" className="flex h-42 flex-col gap-3.5 p-4">
      <Skeleton shape="circle" />
      <Skeleton shape="block" className="h-6 w-32" />
      <Skeleton className="w-42.5" />
      <Skeleton className="h-3.5 w-full" />
    </Card>
  );
}

/** One loading zone card: title, finding, figures, chart, button and list rows. */
function ZoneSkeleton() {
  return (
    <Card surface="well" className="flex h-230.25 flex-col gap-6 p-6">
      <Skeleton shape="block" className="h-5 w-37.5" />
      <Skeleton shape="block" className="h-6.5 w-70" />
      <Skeleton className="h-3.5 w-107.5 max-w-full" />
      <div className="flex gap-6">
        <Skeleton shape="block" className="w-32.5" />
        <Skeleton shape="block" className="w-32.5" />
        <Skeleton shape="block" className="w-32.5" />
      </div>
      <Skeleton shape="block" className="h-45 w-full" />
      <Skeleton shape="block" className="h-9 w-28" />
      {Array.from({ length: 5 }, (_, index) => (
        <Skeleton key={index} shape="block" className="w-full" />
      ))}
    </Card>
  );
}

/**
 * The dashboard while its data loads (Figma 01.3): skeletons in the shape
 * of the final layout, so nothing jumps when the figures arrive. Headings
 * and controls that need no data are already in place. The skeletons
 * appear only after 200ms (the Skeleton component's delay), and the
 * loading is announced once, politely.
 */
export function DashboardSkeleton() {
  const overviewId = useId();
  const findingsId = useId();
  return (
    <div className="flex flex-col gap-6 p-6">
      <p role="status" className="sr-only">
        Loading Cost Guardian
      </p>
      <section aria-labelledby={overviewId} className="flex flex-col gap-4">
        <OverviewHeader headingId={overviewId} />
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <StatCardSkeleton key={index} />
          ))}
        </div>
      </section>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ZoneSkeleton />
        <ZoneSkeleton />
      </div>
      <section aria-labelledby={findingsId} className="flex flex-col gap-4">
        <FindingsHeading headingId={findingsId} />
        {/*
         * The counts need data, so the tabs wait without them and cannot be used yet.
         * The loading table sits inside the chosen tab's panel, so the tab points at
         * a panel that exists (decision 25).
         */}
        <Tabs value="all" className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <TabsList aria-label="Filter findings">
              <TabsTrigger value="all">All findings</TabsTrigger>
              <TabsTrigger value="needs-you" disabled>
                Needs you
              </TabsTrigger>
              <TabsTrigger value="watching" disabled>
                Watching
              </TabsTrigger>
              <TabsTrigger value="done" disabled>
                Done
              </TabsTrigger>
            </TabsList>
            <span className="min-w-0 flex-1" />
            <FindingsToolbarActions />
          </div>
          <TabsContent value="all" tabIndex={-1}>
            <Card surface="well" className="flex h-75.5 flex-col gap-6 rounded-md p-5">
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} shape="block" className="h-5.5 w-full" />
              ))}
            </Card>
          </TabsContent>
        </Tabs>
      </section>
    </div>
  );
}
