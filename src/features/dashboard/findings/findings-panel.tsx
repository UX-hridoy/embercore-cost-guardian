"use client";

import { useState } from "react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { formatNumber } from "../../shared/format";
import {
  rowsForTab,
  type EmptyMessage,
  type FindingRowView,
  type FindingTab,
} from "../model/finding-rows";
import { useReviewHref } from "../review-link";
import { FindingsPagination } from "./findings-pagination";
import { FindingsTable } from "./findings-table";
import { FindingsToolbarActions } from "./findings-toolbar";
import { paginate, type PageSize } from "./paginate";
import { useStopOutcomes } from "./use-stop-outcomes";

export const FINDING_TABS: { value: FindingTab; label: string }[] = [
  { value: "all", label: "All findings" },
  { value: "needs-you", label: "Needs you" },
  { value: "watching", label: "Watching" },
  { value: "done", label: "Done" },
];

export type FindingsPanelProps = {
  /** Every finding, already sorted. */
  rows: FindingRowView[];
  tab: FindingTab;
  onTabChange: (tab: FindingTab) => void;
  /** What each tab says when it has no rows. */
  empty: Record<FindingTab, EmptyMessage>;
  /** True while approving is refused (stale data): Review buttons are disabled. */
  reviewBlocked?: boolean;
  /** The id of the text that says why (the stale banner). */
  blockedReasonId?: string;
};

/**
 * The findings table with its tabs, toolbar and page controls: the one
 * table of the dashboard (01.1) and the findings page (01.8, 01.9). Each
 * tab shows its own columns. Money at stake first, 10 rows a page; a new
 * tab starts on page 1.
 */
export function FindingsPanel({
  rows,
  tab,
  onTabChange,
  empty,
  reviewBlocked = false,
  blockedReasonId,
}: FindingsPanelProps) {
  const [paging, setPaging] = useState<{ tab: FindingTab; page: number }>({ tab, page: 1 });
  const [size, setSize] = useState<PageSize>(10);
  const reviewHref = useReviewHref();

  // Changing tab (here or through the address) starts again on page 1.
  const page = paging.tab === tab ? paging.page : 1;
  const current = paginate(rowsForTab(rows, tab), page, size);
  const stopOutcome = useStopOutcomes(current.rows);
  const count = (value: FindingTab) => rowsForTab(rows, value).length;

  return (
    <Tabs
      value={tab}
      onValueChange={(next) => onTabChange(next as FindingTab)}
      className="flex flex-col gap-4"
    >
      <div className="flex items-center gap-2">
        <TabsList aria-label="Filter findings">
          {FINDING_TABS.map(({ value, label }) => (
            <TabsTrigger key={value} value={value}>
              {value === "all" ? label : `${label} · ${formatNumber(count(value))}`}
            </TabsTrigger>
          ))}
        </TabsList>
        <span className="min-w-0 flex-1" />
        <FindingsToolbarActions />
      </div>
      <TabsContent value={tab} className="flex flex-col gap-4">
        <FindingsTable
          tab={tab}
          rows={current.rows}
          caption={`Guardian findings: ${FINDING_TABS.find((t) => t.value === tab)?.label ?? ""}`}
          empty={empty[tab]}
          context={{ reviewHref, stopOutcome, reviewBlocked, blockedReasonId }}
        />
        {current.rows.length > 0 ? (
          <FindingsPagination
            page={current}
            size={size}
            onSizeChange={(next) => {
              setSize(next);
              setPaging({ tab, page: 1 });
            }}
            onPageChange={(next) => setPaging({ tab, page: next })}
          />
        ) : null}
      </TabsContent>
    </Tabs>
  );
}
