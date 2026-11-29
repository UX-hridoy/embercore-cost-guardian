"use client";

import {
  AlarmClock,
  Check,
  Clock,
  Eye,
  Gauge,
  HardDrive,
  Hourglass,
  Network,
  Radio,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { Confidence } from "@/components/guardian/confidence/confidence";
import { Skeleton } from "@/components/guardian/skeleton/skeleton";
import { TruncatedText } from "@/components/guardian/truncated-text/truncated-text";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";

import type { BadgeIcon, FindingBadge, FindingRowView, FindingTab } from "../model/finding-rows";
import { ReviewButton } from "../zones/review-button";
import { RowMenu } from "./row-menu";

/** What a cell may need besides its row: links, the Done outcomes, and whether Review is blocked. */
export type CellContext = {
  reviewHref: (insightId: string) => string;
  /** The Outcome badge of a completed stop, once its action is read; undefined while it loads. */
  stopOutcome: (actionId: string) => FindingBadge | undefined;
  /** True while approving is refused (stale data): Review buttons are disabled. */
  reviewBlocked: boolean;
  blockedReasonId?: string;
};

/**
 * One column of the findings table: heading, width, alignment and cell
 * together, so a heading can never sit over the wrong column (decision 36).
 * Widths are Figma's; "Finding" takes the room left. Type and Confidence
 * drop below 1280px (Figma 01.12).
 */
export type FindingColumn = {
  key: string;
  heading: string;
  headingHidden?: boolean;
  /** Width class, set on the heading only. */
  width?: string;
  align?: "left" | "right";
  /** Classes on the heading and every cell, for columns that hide at some widths. */
  visibility?: string;
  cell: (row: FindingRowView, context: CellContext) => ReactNode;
};

const typeIcon: Record<FindingRowView["type"], LucideIcon> = {
  Idle: Gauge,
  Budget: Wallet,
  Reserved: Gauge,
  Storage: HardDrive,
};

const badgeIcon: Record<BadgeIcon, LucideIcon> = {
  protected: ShieldCheck,
  serving: Radio,
  queued: Hourglass,
  "part-of-job": Network,
  active: Eye,
  restarted: RotateCcw,
  stale: Clock,
  snoozed: AlarmClock,
  stopped: Check,
  automatic: ShieldCheck,
  resolved: Check,
  "became-busy": RefreshCw,
  muted: Clock,
  dismissed: X,
};

/** A word with its icon in an outline badge: color is never the only signal. */
function IconBadge({ badge }: { badge: FindingBadge }) {
  return (
    <Badge variant="outline">
      <Icon icon={badgeIcon[badge.icon]} />
      {badge.label}
    </Badge>
  );
}

function StatusCell({ row }: { row: FindingRowView }) {
  if (row.group === "needs-you") return <Badge>Needs you</Badge>;
  return (
    <Badge variant="outline">
      <Icon icon={row.group === "done" ? Check : Eye} />
      {row.group === "done" ? "Done" : "Watching"}
    </Badge>
  );
}

function OutcomeCell({ row, context }: { row: FindingRowView; context: CellContext }) {
  const badge = row.outcome ?? (row.stopActionId ? context.stopOutcome(row.stopActionId) : null);
  if (badge) return <IconBadge badge={badge} />;
  // Who approved the stop is still being read.
  return <Skeleton shape="block" className="h-5.5 w-22" aria-label="Loading outcome" />;
}

function ActionCell({ row, context }: { row: FindingRowView; context: CellContext }) {
  if (row.canReview) {
    return (
      <ReviewButton
        href={context.reviewHref(row.id)}
        label="Review"
        ariaLabel={`Review: ${row.title}`}
        variant="outline"
        size="sm"
        blocked={context.reviewBlocked}
        blockedReasonId={context.blockedReasonId}
      />
    );
  }
  return <RowMenu title={row.title} reviewHref={context.reviewHref(row.id)} />;
}

const WIDE_ONLY = "hidden xl:table-cell";

/** A text cell that stays on one line and is cut off with "…", the full text in a tooltip. */
const text = (value: string) => <TruncatedText text={value} />;

const FINDING: FindingColumn = {
  key: "finding",
  heading: "Finding",
  cell: (row) => text(row.title),
};
const RESOURCE: FindingColumn = {
  key: "resource",
  heading: "Resource",
  width: "w-40",
  cell: (row) => text(row.resource),
};
const TYPE: FindingColumn = {
  key: "type",
  heading: "Type",
  width: "w-22.5",
  visibility: WIDE_ONLY,
  cell: (row) => (
    <Badge variant="outline">
      <Icon icon={typeIcon[row.type]} />
      {row.type}
    </Badge>
  ),
};
const CONFIDENCE: FindingColumn = {
  key: "confidence",
  heading: "Confidence",
  width: "w-32.5",
  visibility: WIDE_ONLY,
  cell: (row) =>
    row.confidence.kind === "level" ? (
      <Confidence signals={row.confidence.signals} label={row.confidence.label} />
    ) : (
      <Badge variant="outline">{row.confidence.label}</Badge>
    ),
};
const AT_STAKE: FindingColumn = {
  key: "atStake",
  heading: "At stake",
  width: "w-30",
  align: "right",
  cell: (row) => text(row.atStake),
};
const ACTION: FindingColumn = {
  key: "action",
  heading: "Action",
  headingHidden: true,
  width: "w-24",
  cell: (row, context) => <ActionCell row={row} context={context} />,
};

/** All findings and Needs you: the columns 01.1 draws. */
const STATUS_COLUMNS: readonly FindingColumn[] = [
  FINDING,
  RESOURCE,
  TYPE,
  CONFIDENCE,
  { key: "status", heading: "Status", width: "w-30", cell: (row) => <StatusCell row={row} /> },
  AT_STAKE,
  {
    key: "saves",
    heading: "Saves",
    width: "w-42.5",
    align: "right",
    cell: (row) => text(row.saves),
  },
  ACTION,
];

/** The columns of each tab (01.1; Watching 01.8; Done 01.9). */
const COLUMNS: Record<FindingTab, readonly FindingColumn[]> = {
  all: STATUS_COLUMNS,
  "needs-you": STATUS_COLUMNS,
  watching: [
    FINDING,
    RESOURCE,
    TYPE,
    CONFIDENCE,
    {
      key: "why",
      heading: "Why",
      width: "w-30",
      cell: (row) => (row.why ? <IconBadge badge={row.why} /> : null),
    },
    AT_STAKE,
    {
      key: "will",
      heading: "Guardian will",
      width: "w-42.5",
      align: "right",
      cell: (row) => text(row.will),
    },
    ACTION,
  ],
  done: [
    FINDING,
    RESOURCE,
    TYPE,
    CONFIDENCE,
    {
      key: "outcome",
      heading: "Outcome",
      width: "w-30",
      cell: (row, context) => <OutcomeCell row={row} context={context} />,
    },
    AT_STAKE,
    {
      key: "result",
      heading: "Result",
      width: "w-42.5",
      align: "right",
      cell: (row) => text(row.result),
    },
    ACTION,
  ],
};

export function columnsForTab(tab: FindingTab): readonly FindingColumn[] {
  return COLUMNS[tab];
}
