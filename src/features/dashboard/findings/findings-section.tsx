"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useId, useState } from "react";

import { FINDINGS_PATH } from "../../shell/nav-items";
import type { EmptyMessage, FindingRowView, FindingTab } from "../model/finding-rows";
import { FindingsPanel } from "./findings-panel";

/** "Everything Cost Guardian has flagged…": the description of All findings, on both pages. */
export const ALL_FINDINGS_DESCRIPTION =
  "Everything Cost Guardian has flagged, proposed or done this month, with the money at stake.";

/** The address of the findings page, keeping `?scenario=` so a demo stays in its state. */
export function useFindingsHref(tab: FindingTab = "all"): string {
  const searchParams = useSearchParams();
  const next = new URLSearchParams();
  const scenario = searchParams.get("scenario");
  if (scenario) next.set("scenario", scenario);
  if (tab !== "all") next.set("tab", tab);
  const query = next.toString();
  return query ? `${FINDINGS_PATH}?${query}` : FINDINGS_PATH;
}

/**
 * The heading and description of "Guardian findings" on the dashboard,
 * shared with the loading state. The heading is a quiet link to the
 * findings page; it looks exactly as drawn and underlines on hover.
 * `href` keeps the demo scenario; the loading state, rendered before the
 * address can be read, links to the plain page.
 */
export function FindingsHeading({
  headingId,
  href = FINDINGS_PATH,
}: {
  headingId: string;
  href?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <h2 id={headingId} className="text-title-lg text-foreground">
        <Link
          href={href}
          className="focus-visible:ring-ring/55 focus-visible:ring-focus rounded-xs underline-offset-4 outline-none hover:underline"
        >
          Guardian findings
        </Link>
      </h2>
      <p className="text-muted-foreground text-sm">{ALL_FINDINGS_DESCRIPTION}</p>
    </div>
  );
}

type FindingsSectionProps = {
  rows: FindingRowView[];
  empty: Record<FindingTab, EmptyMessage>;
  reviewBlocked?: boolean;
  blockedReasonId?: string;
};

/**
 * "Guardian findings" on the dashboard (Figma 01.1): tabs that filter by
 * status, the table and the page controls. The tab is kept on this page
 * only; the findings page puts it in the address.
 */
export function FindingsSection({
  rows,
  empty,
  reviewBlocked,
  blockedReasonId,
}: FindingsSectionProps) {
  const headingId = useId();
  const [tab, setTab] = useState<FindingTab>("all");
  const href = useFindingsHref();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4" data-focus-home="findings">
      <FindingsHeading headingId={headingId} href={href} />
      <FindingsPanel
        rows={rows}
        tab={tab}
        onTabChange={setTab}
        empty={empty}
        reviewBlocked={reviewBlocked}
        blockedReasonId={blockedReasonId}
      />
    </section>
  );
}
