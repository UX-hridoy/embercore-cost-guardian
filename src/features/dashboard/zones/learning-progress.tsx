"use client";

import Link from "next/link";

import { MetaChip } from "@/components/guardian/meta-chip/meta-chip";
import { Metric } from "@/components/guardian/metric/metric";
import { TickMeter } from "@/components/guardian/tick-meter/tick-meter";
import { Button } from "@/components/ui/button";

import { GUARDRAILS_PATH } from "../../shell/nav-items";
import type { DashboardData } from "../model/dashboard-data";
import { learningView } from "../model/idle-states";
import { ZoneFinding, ZoneMetrics, ZoneReassurance } from "./zone-card";

/**
 * First use (01.2): Guardian was just switched on and needs its first
 * hours of measurements before it can call anything idle. A meter shows
 * the time measured against the time needed, in place of the idle chart.
 */
export function LearningProgress({ data }: { data: DashboardData }) {
  const view = learningView(data);
  return (
    <>
      <ZoneFinding headline={view.headline} description={view.description}>
        <MetaChip kind="time" label={view.switchedOn} />
      </ZoneFinding>
      <ZoneMetrics>
        <Metric label="Watching" value={view.watching} />
        <Metric label="Measured so far" value={view.measured} />
        <Metric label="First check" value={view.firstCheck} />
      </ZoneMetrics>
      {/* The chart's 180px slot (01.2): the meter 52px down, the axis 10px under it. */}
      <div className="flex h-45 flex-col gap-2.5 pt-13">
        <TickMeter
          value={view.meter.value}
          label={view.meter.label}
          valueText={view.meter.valueText}
          className="w-full"
        />
        {/* The meter's ends and now; the meter itself is read with its value text. */}
        <div
          aria-hidden="true"
          className="text-axis text-muted-foreground flex justify-between uppercase"
        >
          <span>{view.axis.start}</span>
          <span>{view.axis.now}</span>
          <span>{view.axis.end}</span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button asChild>
          <Link href={GUARDRAILS_PATH}>Set up guardrails</Link>
        </Button>
        <ZoneReassurance>Nothing needs you yet.</ZoneReassurance>
      </div>
    </>
  );
}
