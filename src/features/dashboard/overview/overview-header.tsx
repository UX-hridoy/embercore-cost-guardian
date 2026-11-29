"use client";

import Link from "next/link";
import type { Ref } from "react";

import { NOT_IN_PROTOTYPE_PATH } from "../../shell/nav-items";

/**
 * The Overview title row: the heading and "View report". There is no time
 * range: every figure on the dashboard is "right now" or "this budget
 * month", so a period switch would have nothing honest to change
 * (decision 70).
 */
export function OverviewHeader({
  headingId,
  headingRef,
}: {
  headingId: string;
  /** Lets the page focus the heading from script (after Resume); it is not a Tab stop. */
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  return (
    <div className="flex h-8 items-center gap-3">
      <h2
        id={headingId}
        ref={headingRef}
        tabIndex={-1}
        className="text-title-lg text-foreground outline-none"
      >
        Overview
      </h2>
      <span className="min-w-0 flex-1" />
      <Link
        href={`${NOT_IN_PROTOTYPE_PATH}/usage-reports`}
        className="text-caption text-muted-foreground hover:text-foreground focus-visible:ring-ring/55 focus-visible:ring-focus rounded-xs whitespace-nowrap outline-none"
      >
        View report
      </Link>
    </div>
  );
}
