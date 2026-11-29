"use client";

import Link from "next/link";
import { useState } from "react";

import { KeyValueList, KeyValueRow } from "@/components/guardian/key-value-row/key-value-row";
import { MetaChip } from "@/components/guardian/meta-chip/meta-chip";
import { Metric } from "@/components/guardian/metric/metric";
import { SpendChart } from "@/components/guardian/spend-chart/spend-chart";
import { ZoneHeaderLink } from "@/components/guardian/zone-header/zone-header";
import { Button } from "@/components/ui/button";

import { RaiseBudgetDialog } from "../../budget/raise-budget-dialog";
import { GUARDRAILS_PATH } from "../../shell/nav-items";
import type { DashboardData } from "../model/dashboard-data";
import { noBudgetView } from "../model/no-budget";
import { isStale } from "../model/page-state";
import {
  budgetWithLimit,
  spendActions,
  spendChartView,
  spendFooter,
  spendHeadline,
  spendMetrics,
  spendRows,
} from "../model/spend-figures";
import { useReviewHref } from "../review-link";
import { ReviewButton } from "./review-button";
import { SpendList } from "./spend-list";
import { ZoneCard, ZoneFinding, ZoneMetrics, ZoneReassurance } from "./zone-card";

type SpendGuardrailsCardProps = {
  data: DashboardData;
  /** The id of the text that says why approving is blocked (the stale banner). */
  blockedReasonId?: string;
};

/** Spend Guardrails: overspending in the future (Figma 01.1, right card; states on 01.10). */
export function SpendGuardrailsCard({ data, blockedReasonId }: SpendGuardrailsCardProps) {
  const budget = budgetWithLimit(data);
  return budget ? (
    <BudgetCard data={data} budget={budget} blockedReasonId={blockedReasonId} />
  ) : (
    <NoBudgetCard data={data} />
  );
}

function Footer({ warn, pause, hardStop }: { warn: string; pause: string; hardStop: string }) {
  return (
    <KeyValueList orientation="horizontal">
      <KeyValueRow layout="stacked" label="Warn" value={warn} />
      <KeyValueRow layout="stacked" label="Propose pause" value={pause} />
      <KeyValueRow layout="stacked" label="Hard stop" value={hardStop} />
    </KeyValueList>
  );
}

function BudgetCard({
  data,
  budget,
  blockedReasonId,
}: SpendGuardrailsCardProps & { budget: NonNullable<ReturnType<typeof budgetWithLimit>> }) {
  const reviewHref = useReviewHref();
  const headline = spendHeadline(data, budget);
  const metrics = spendMetrics(budget);
  const actions = spendActions(data, budget);
  const [raising, setRaising] = useState(false);

  const card = (
    <ZoneCard
      title="Spend Guardrails"
      tag="Future"
      bodyGap="tight"
      link={
        <ZoneHeaderLink asChild>
          <Link href={GUARDRAILS_PATH}>Edit guardrails</Link>
        </ZoneHeaderLink>
      }
      body={
        <>
          <ZoneFinding headline={headline.headline} description={headline.description}>
            <MetaChip kind="project" label={headline.project} />
            <MetaChip kind="date" label={headline.resets} />
            {headline.setBy ? (
              <MetaChip
                kind="owner"
                initial={headline.setBy.initial}
                label={headline.setBy.label}
              />
            ) : null}
          </ZoneFinding>
          <ZoneMetrics>
            <Metric label="Spent" value={metrics.spent} />
            <Metric
              label={metrics.second.label}
              value={metrics.second.value}
              tone={metrics.second.tone}
            />
            <Metric label={metrics.todayLabel} value={metrics.today} />
          </ZoneMetrics>
          <SpendChart {...spendChartView(data, budget)} />
          <div className="flex items-center gap-2">
            {actions.review ? (
              <ReviewButton
                href={reviewHref(actions.review.insightId)}
                label={actions.review.label}
                variant={actions.review.variant}
                blocked={isStale(data)}
                blockedReasonId={blockedReasonId}
              />
            ) : null}
            {actions.editGuardrails ? (
              <Button asChild variant="outline">
                <Link href={GUARDRAILS_PATH}>Edit guardrails</Link>
              </Button>
            ) : null}
            {actions.raiseBudget ? (
              <Button variant="ghost" onClick={() => setRaising(true)}>
                Raise budget
              </Button>
            ) : null}
            {actions.reassurance ? <ZoneReassurance>{actions.reassurance}</ZoneReassurance> : null}
          </div>
        </>
      }
      list={<SpendList rows={spendRows(data)} />}
      footer={<Footer {...spendFooter(budget)} />}
    />
  );

  return (
    <>
      {card}
      <RaiseBudgetDialog
        open={raising}
        onOpenChange={setRaising}
        budget={budget}
        project={data.project}
        now={data.now}
      />
    </>
  );
}

/** No budget set (01.10, 01.2): spend so far, and a way to set a limit. */
function NoBudgetCard({ data }: { data: DashboardData }) {
  const view = noBudgetView(data);
  return (
    <ZoneCard
      title="Spend Guardrails"
      tag="Future"
      bodyGap="tight"
      link={
        <ZoneHeaderLink asChild>
          <Link href={GUARDRAILS_PATH}>Set up guardrails</Link>
        </ZoneHeaderLink>
      }
      body={
        <>
          <ZoneFinding headline={view.headline} description={view.description}>
            <MetaChip kind="project" label={view.project} />
          </ZoneFinding>
          <ZoneMetrics>
            <Metric label="Spent" value={view.spent} />
            <Metric label="Budget" value="None" />
            <Metric label="Today" value={view.today} />
          </ZoneMetrics>
          <SpendChart {...view.chart} />
          <div className="flex items-center gap-2">
            {/* Setting a budget is the budget panel, card 5d. */}
            <Button>Set a budget</Button>
            <ZoneReassurance>{view.reassurance}</ZoneReassurance>
          </div>
        </>
      }
      list={<SpendList rows={spendRows(data)} />}
      footer={<Footer {...view.footer} />}
    />
  );
}
