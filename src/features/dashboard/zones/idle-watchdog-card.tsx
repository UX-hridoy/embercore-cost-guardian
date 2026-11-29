"use client";

import Link from "next/link";
import { useState } from "react";

import { IdleTimelineChart } from "@/components/guardian/idle-timeline-chart/idle-timeline-chart";
import { KeyValueList, KeyValueRow } from "@/components/guardian/key-value-row/key-value-row";
import { MetaChip } from "@/components/guardian/meta-chip/meta-chip";
import { Metric } from "@/components/guardian/metric/metric";
import { ZoneHeaderLink } from "@/components/guardian/zone-header/zone-header";
import { Button } from "@/components/ui/button";

import { useActionWatch } from "../../review/action-watch";
import { MoreMenu } from "../../review/menus/more-menu";
import { SnoozeMenu } from "../../review/menus/snooze-menu";
import { gpusPhrase, resourceFacts } from "../../review/model/review-input";
import { useReviewParam } from "../../review/use-review-param";

import { ACTIVITY_PATH, NOT_IN_PROTOTYPE_PATH } from "../../shell/nav-items";
import type { DashboardData } from "../model/dashboard-data";
import { clusterRows, idleFindingView, idleFooter, idleTimelineView } from "../model/idle-figures";
import { allClearView, fleetTimelineView } from "../model/idle-states";
import { isLearning, isStale } from "../model/page-state";
import { useReviewHref } from "../review-link";
import { ClusterList } from "./cluster-list";
import { LearningProgress } from "./learning-progress";
import { ReviewButton } from "./review-button";
import { ZoneCard, ZoneFinding, ZoneMetrics, ZoneReassurance } from "./zone-card";

type IdleWatchdogCardProps = {
  data: DashboardData;
  /** The id of the text that says why approving is blocked (the stale banner). */
  blockedReasonId?: string;
};

/**
 * Idle Watchdog: waste happening now (Figma 01.1, left card). Its body is
 * the pinned idle finding; before Guardian has enough measurements, the
 * first-use progress (01.2); with nothing idle, all clear (01.4).
 */
export function IdleWatchdogCard({ data, blockedReasonId }: IdleWatchdogCardProps) {
  const footer = idleFooter(data);
  return (
    <ZoneCard
      title="Idle Watchdog"
      tag="Now"
      link={
        <ZoneHeaderLink asChild>
          <Link href={`${NOT_IN_PROTOTYPE_PATH}/instances`}>All instances</Link>
        </ZoneHeaderLink>
      }
      body={<IdleBody data={data} blockedReasonId={blockedReasonId} />}
      list={<ClusterList rows={clusterRows(data)} />}
      footer={
        <KeyValueList orientation="horizontal">
          <KeyValueRow layout="stacked" label="Watching" value={footer.watching} />
          <KeyValueRow layout="stacked" label="Idle now" value={footer.idleNow} />
          <KeyValueRow layout="stacked" label="Protected" value={footer.protected} />
        </KeyValueList>
      }
    />
  );
}

function IdleBody({ data, blockedReasonId }: IdleWatchdogCardProps) {
  if (isLearning(data)) return <LearningProgress data={data} />;
  const finding = idleFindingView(data);
  if (!finding) return <AllClear data={data} />;
  return <PinnedFinding data={data} blockedReasonId={blockedReasonId} />;
}

/** The idle finding that has wasted the most, with its figures, timeline and buttons. */
function PinnedFinding({ data, blockedReasonId }: IdleWatchdogCardProps) {
  const reviewHref = useReviewHref();
  const finding = idleFindingView(data);
  const timeline = idleTimelineView(data);
  if (!finding) return null;
  const stale = isStale(data);
  const reassurance = stale ? "Waiting for fresh data." : finding.reassurance;
  return (
    <>
      <ZoneFinding headline={finding.headline} description={finding.description}>
        <MetaChip kind="owner" initial={finding.owner.initial} label={finding.owner.email} />
        <MetaChip kind="region" label={finding.region} />
        <MetaChip kind="capacity" label={finding.capacity} />
      </ZoneFinding>
      <ZoneMetrics>
        <Metric label="Wasted so far" value={finding.wastedSoFar} tone="wasted" />
        <Metric label="Saves up to, per day" value={finding.savesPerDay} />
        <Metric
          label="Confidence"
          value={finding.confidence.value}
          suffix={finding.confidence.suffix}
        />
      </ZoneMetrics>
      {timeline ? <IdleTimelineChart {...timeline} /> : null}
      <div className="flex items-center gap-2">
        {finding.canReview ? (
          <ReviewButton
            href={reviewHref(finding.insightId)}
            label="Review & fix"
            blocked={stale}
            blockedReasonId={blockedReasonId}
          />
        ) : null}
        <FindingMenus data={data} />
        {reassurance ? <ZoneReassurance>{reassurance}</ZoneReassurance> : null}
      </div>
    </>
  );
}

/**
 * Snooze and More on the pinned finding (board 06.1). A stop without
 * snapshot started here opens the review panel to show its progress; a
 * refused change is said in plain words under the buttons.
 */
function FindingMenus({ data }: { data: DashboardData }) {
  const { open } = useReviewParam();
  const watch = useActionWatch();
  const [error, setError] = useState<string | null>(null);
  const detail = data.topIdle;
  const facts = detail
    ? resourceFacts({ insight: detail.insight, instances: data.instances })
    : null;
  if (!detail || !facts) return null;
  const { insight, action } = detail;
  return (
    <>
      <SnoozeMenu insightId={insight.id} onError={setError} />
      <MoreMenu
        insightId={insight.id}
        action={action}
        resource={{ id: facts.id, name: facts.name, machineCount: facts.machineCount }}
        muteDays={data.settings.idleRule.muteDays}
        stale={isStale(data)}
        onClosed={() => setError(null)}
        onStarted={(started) => {
          watch.watch({
            insightId: insight.id,
            actionId: started.id,
            stoppedTitle: `${gpusPhrase(facts)} stopped`,
          });
          open(insight.id);
        }}
        onError={setError}
      />
      {error ? (
        <p role="alert" className="text-destructive text-caption">
          {error}
        </p>
      ) : null}
    </>
  );
}

/** Nothing is idle (01.4): the last check, the month's figures and the fleet's last 48 hours. */
function AllClear({ data }: { data: DashboardData }) {
  const view = allClearView(data);
  const timeline = fleetTimelineView(data);
  return (
    <>
      <ZoneFinding headline={view.headline} description={view.description}>
        <MetaChip kind="time" label={view.lastCheck} />
        <MetaChip kind="time" label={view.nextCheck} />
      </ZoneFinding>
      <ZoneMetrics>
        <Metric label="Wasted now" value={view.wastedNow} />
        <Metric label="Saved this month" value={view.savedThisMonth} />
        <Metric label="Idle GPUs" value={view.idleGpus.value} suffix={view.idleGpus.suffix} />
      </ZoneMetrics>
      {timeline ? <IdleTimelineChart {...timeline} /> : null}
      <div className="flex items-center gap-2">
        <Button asChild>
          <Link href={ACTIVITY_PATH}>View activity</Link>
        </Button>
        <ZoneReassurance>Nothing needs you.</ZoneReassurance>
      </div>
    </>
  );
}
