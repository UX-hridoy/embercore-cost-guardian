"use client";

import { Card } from "@/components/guardian/card/card";
import { Skeleton } from "@/components/guardian/skeleton/skeleton";
import { cn } from "@/lib/utils";

/** One card's place while it loads: its title row and a few rows. */
function CardSkeleton({ rows, className }: { rows: number; className?: string }) {
  return (
    <Card className={cn("flex flex-col gap-5 p-6", className)}>
      <Skeleton className="h-6 w-56" />
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} shape="block" className="h-10 w-full" />
      ))}
    </Card>
  );
}

/**
 * The Guardrails page while it loads: the heading and the four cards in
 * their final places, with skeleton rows. Announced once, politely.
 */
export function GuardrailsSkeleton() {
  return (
    <div className="flex flex-col gap-6 p-6">
      <p role="status" className="sr-only">
        Loading guardrails
      </p>
      <div className="flex flex-col gap-1">
        <h2 className="text-title-lg text-foreground">Guardrails</h2>
        <p className="text-muted-foreground text-sm">
          The limits Guardian works inside. It never crosses them.
        </p>
      </div>
      <CardSkeleton rows={4} />
      <div className="flex gap-4">
        <CardSkeleton rows={4} className="flex-1" />
        <CardSkeleton rows={4} className="flex-1" />
      </div>
      <CardSkeleton rows={2} />
    </div>
  );
}
