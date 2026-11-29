"use client";

import { Card } from "@/components/guardian/card/card";
import { Skeleton } from "@/components/guardian/skeleton/skeleton";

import { FindingsToolbarActions } from "../dashboard/findings/findings-toolbar";

/**
 * The findings page while it loads: the heading, the toolbar and a table
 * of skeleton rows in the final layout. Announced once, politely.
 */
export function FindingsSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-6">
      <p role="status" className="sr-only">
        Loading Guardian findings
      </p>
      <div className="flex flex-col gap-1">
        <h2 className="text-title-lg text-foreground">Guardian findings</h2>
        <Skeleton className="h-5 w-104" />
      </div>
      <div className="flex items-center gap-2">
        <Skeleton shape="block" className="h-9 w-101" />
        <span className="min-w-0 flex-1" />
        <FindingsToolbarActions />
      </div>
      <Card surface="well" className="flex h-75.5 flex-col gap-6 rounded-md p-5">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} shape="block" className="h-5.5 w-full" />
        ))}
      </Card>
    </div>
  );
}
