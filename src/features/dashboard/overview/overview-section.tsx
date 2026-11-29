"use client";

import { useId, type Ref } from "react";

import type { StatFigure } from "../model/stat-figures";
import { OverviewHeader } from "./overview-header";
import { StatCards } from "./stat-cards";

type OverviewSectionProps = {
  figures: StatFigure[];
  /** The Overview heading, so the page can move focus to it (after Resume). */
  headingRef?: Ref<HTMLHeadingElement>;
};

/** "Am I OK?" at a glance: the Overview heading and its four figures. */
export function OverviewSection({ figures, headingRef }: OverviewSectionProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <OverviewHeader headingId={headingId} headingRef={headingRef} />
      <StatCards figures={figures} />
    </section>
  );
}
