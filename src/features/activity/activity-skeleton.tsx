"use client";

import { Card } from "@/components/guardian/card/card";
import { Skeleton } from "@/components/guardian/skeleton/skeleton";

/**
 * The Activity page before the browser has its data: the heading, the
 * toolbar and both cards in their final places. Announced once, politely.
 */
export function ActivitySkeleton() {
  return (
    <div className="flex flex-col gap-6 p-6">
      <p role="status" className="sr-only">
        Loading activity
      </p>
      <div className="flex flex-col gap-1">
        <h2 className="text-title-lg text-foreground">Activity</h2>
        <p className="text-muted-foreground text-sm">
          Everything Guardian saw, proposed and did, and who approved it.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Skeleton shape="block" className="h-9 w-69" />
        <span className="min-w-0 flex-1" />
        <Skeleton shape="block" className="h-8 w-48" />
      </div>
      <div className="flex items-start gap-4">
        <Card className="flex h-187.5 min-w-0 flex-1 flex-col gap-6 p-6">
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} shape="block" className="h-10 w-full" />
          ))}
        </Card>
        <Card className="flex h-145.5 w-88 shrink-0 flex-col gap-6 p-6">
          <Skeleton className="h-6 w-32" />
          <Skeleton shape="block" className="h-20 w-full" />
          <Skeleton shape="block" className="h-20 w-full" />
        </Card>
      </div>
    </div>
  );
}
