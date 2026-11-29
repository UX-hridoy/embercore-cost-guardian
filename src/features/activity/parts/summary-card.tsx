"use client";

import { useId } from "react";

import { Card } from "@/components/guardian/card/card";
import { KeyValueList, KeyValueRow } from "@/components/guardian/key-value-row/key-value-row";
import { Metric } from "@/components/guardian/metric/metric";
import { Skeleton } from "@/components/guardian/skeleton/skeleton";
import { StateMessage } from "@/components/guardian/state-message/state-message";

import { useActivitySummary } from "../../shared/queries/use-activity-summary";
import { summaryView } from "../model/summary-view";
import { WeeklyBars } from "./weekly-bars";

/**
 * The "This month" card of the Activity page (Figma 05.1), from
 * `getActivitySummary()`: Saved with its weekly bars, Actions taken,
 * Undone, then what Guardian stopped, paused and muted. Every count is
 * worked out by the data layer from the findings and actions.
 *
 * The dot texture's indigo glow from the top is Figma's "Pixel Texture"
 * on this card; it is decoration.
 */
export function SummaryCard() {
  const headingId = useId();
  const summary = useActivitySummary();

  return (
    <Card asChild>
      <section
        aria-labelledby={headingId}
        className="relative flex w-88 shrink-0 flex-col gap-6 px-6 pt-6 pb-3"
      >
        <span
          aria-hidden="true"
          className="pixel-texture pixel-texture-summary pointer-events-none absolute -inset-x-px -top-px h-37.5"
        />
        <div className="relative flex items-center gap-3">
          <h3 id={headingId} className="text-title-md text-foreground min-w-0 flex-1">
            This month
          </h3>
          {summary.data ? (
            <p className="text-caption text-muted-foreground">{summaryView(summary.data).month}</p>
          ) : null}
        </div>
        <SummaryBody summary={summary} />
      </section>
    </Card>
  );
}

function SummaryBody({ summary }: { summary: ReturnType<typeof useActivitySummary> }) {
  if (summary.isPending) {
    return (
      <div className="relative flex flex-col gap-5">
        <Skeleton className="h-7 w-32" />
        <Skeleton shape="block" className="h-12 w-full" />
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-7 w-16" />
      </div>
    );
  }
  if (summary.isError) {
    return (
      <div role="alert" className="relative py-6">
        <StateMessage
          tone="danger"
          level={4}
          title="Couldn’t load this month"
          detail="No totals are shown, because they could be out of date."
          action={{
            label: "Try again",
            onClick: () => void summary.refetch(),
            loading: summary.isFetching,
          }}
        />
      </div>
    );
  }
  const view = summaryView(summary.data);
  return (
    <>
      <div className="relative flex flex-col gap-5">
        <Metric label="Saved" value={view.saved} />
        <WeeklyBars weeks={view.weeks} />
        <Metric label="Actions taken" value={view.actions.value} suffix={view.actions.suffix} />
        <Metric label="Undone" value={view.undone} />
      </div>
      <KeyValueList className="relative">
        {view.breakdown.map((row) => (
          <KeyValueRow
            key={row.label}
            layout="icon"
            icon={row.icon}
            label={row.label}
            value={row.value}
            amount={row.amount}
          />
        ))}
      </KeyValueList>
    </>
  );
}
