import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Check, Ellipsis, Eye, Gauge, Wallet, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Badge } from "./badge";
import { Button } from "./button";
import { Icon } from "./icon";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";

/**
 * Stories rebuild the findings table from the dashboard (Figma screen
 * 01.1) with its real columns and rows. The confidence meter is a Phase 3
 * component, so that column shows its word only.
 */
const meta = {
  title: "Kit/Table",
  component: Table,
  parameters: { layout: "padded" },
} satisfies Meta<typeof Table>;

export default meta;

type Story = StoryObj<typeof meta>;

type Finding = {
  title: string;
  resource: string;
  type: "Idle" | "Budget";
  confidence: string;
  /** True when Figma draws the confidence as a badge instead of the meter. */
  confidenceIsBadge: boolean;
  status: "Needs you" | "Watching" | "Done";
  atStake: string;
  saves: string;
};

const findings: Finding[] = [
  {
    title: "3 H100s look idle",
    resource: "training-cluster-2",
    type: "Idle",
    confidence: "High",
    confidenceIsBadge: false,
    status: "Needs you",
    atStake: "$214.20",
    saves: "up to $214.88 / day",
  },
  {
    title: "Budget runs out Wednesday",
    resource: "llm-research",
    type: "Budget",
    confidence: "Forecast",
    confidenceIsBadge: true,
    status: "Needs you",
    atStake: "$1,760.00 left",
    saves: "Stays under $10,000",
  },
  {
    title: "Low GPU use, but the network is busy",
    resource: "eval-runner",
    type: "Idle",
    confidence: "Low",
    confidenceIsBadge: false,
    status: "Watching",
    atStake: "Not counted",
    saves: "No action proposed",
  },
  {
    title: "Stopped after a snapshot",
    resource: "eval-runner-4",
    type: "Idle",
    confidence: "High",
    confidenceIsBadge: false,
    status: "Done",
    atStake: "$37.40",
    saves: "$41.80 / day",
  },
  {
    title: "Pause rule set at 95%",
    resource: "llm-research",
    type: "Budget",
    confidence: "Rule by Sam",
    confidenceIsBadge: true,
    status: "Done",
    atStake: "$9,500 trigger",
    saves: "Asks before pausing",
  },
];

const typeIcon: Record<Finding["type"], LucideIcon> = { Idle: Gauge, Budget: Wallet };

function StatusBadge({ status }: { status: Finding["status"] }) {
  if (status === "Needs you") return <Badge>Needs you</Badge>;
  return (
    <Badge variant="outline">
      <Icon icon={status === "Done" ? Check : Eye} />
      {status}
    </Badge>
  );
}

function RowAction({ finding }: { finding: Finding }) {
  if (finding.status === "Needs you") {
    return (
      <Button variant="outline" size="sm" aria-label={`Review: ${finding.title}`}>
        Review
      </Button>
    );
  }
  return (
    <Button variant="ghost" size="icon" aria-label={`More actions: ${finding.title}`}>
      <Icon icon={Ellipsis} />
    </Button>
  );
}

/**
 * The one column definition. The heading, its width, its alignment and
 * what each row shows in it live together, so a header can never sit over
 * the wrong column. Widths are the Figma column widths; "Finding" has
 * none and takes the room that is left (240px in the 1128px table).
 */
type Column = {
  key: string;
  heading: string;
  /** Hide the heading's text from view but keep it for screen readers. */
  headingHidden?: boolean;
  /** The column's width class. Set here and nowhere else. */
  width?: string;
  align?: "left" | "right";
  cell: (finding: Finding) => ReactNode;
};

const columns: Column[] = [
  { key: "finding", heading: "Finding", cell: (finding) => finding.title },
  { key: "resource", heading: "Resource", width: "w-40", cell: (finding) => finding.resource },
  {
    key: "type",
    heading: "Type",
    width: "w-22.5",
    cell: (finding) => (
      <Badge variant="outline">
        <Icon icon={typeIcon[finding.type]} />
        {finding.type}
      </Badge>
    ),
  },
  {
    key: "confidence",
    heading: "Confidence",
    width: "w-32.5",
    cell: (finding) =>
      finding.confidenceIsBadge ? (
        <Badge variant="outline">{finding.confidence}</Badge>
      ) : (
        <span className="font-medium">{finding.confidence}</span>
      ),
  },
  {
    key: "status",
    heading: "Status",
    width: "w-30",
    cell: (finding) => <StatusBadge status={finding.status} />,
  },
  {
    key: "atStake",
    heading: "At stake",
    width: "w-30",
    align: "right",
    cell: (finding) => finding.atStake,
  },
  {
    key: "saves",
    heading: "Saves",
    width: "w-42.5",
    align: "right",
    cell: (finding) => finding.saves,
  },
  {
    key: "action",
    heading: "Action",
    headingHidden: true,
    width: "w-24",
    cell: (finding) => <RowAction finding={finding} />,
  },
];

function FindingsHeader() {
  return (
    <TableHeader>
      <TableRow>
        {columns.map((column) => (
          <TableHead key={column.key} align={column.align} className={column.width}>
            {column.headingHidden ? (
              <span className="sr-only">{column.heading}</span>
            ) : (
              column.heading
            )}
          </TableHead>
        ))}
      </TableRow>
    </TableHeader>
  );
}

function FindingsTable({ rows }: { rows: Finding[] }) {
  return (
    <Table className="min-w-281.5">
      <TableCaption>Guardian findings</TableCaption>
      <FindingsHeader />
      <TableBody>
        {rows.map((finding) => (
          <TableRow key={finding.title}>
            {columns.map((column) => (
              <TableCell key={column.key} align={column.align}>
                {column.cell(finding)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/**
 * The findings table at its designed width, 1128px. Amounts sit on the
 * right of their columns. Each row's action is a real button, so the
 * keyboard reaches it; move the pointer over a row to see the hover fill.
 */
export const Findings: Story = {
  render: () => (
    <div className="w-282">
      <FindingsTable rows={findings} />
    </div>
  ),
};

/**
 * A row that opens the side panel. The row itself is not clickable: its
 * title is a real button in the first cell, reached with the Tab key and
 * pressed with Enter or Space. The hover fill is decoration.
 */
export const RowOpensPanel: Story = {
  render: () => (
    <div className="w-282">
      <Table className="min-w-281.5">
        <TableCaption>Guardian findings</TableCaption>
        <FindingsHeader />
        <TableBody>
          {findings.map((finding) => (
            <TableRow key={finding.title}>
              {columns.map((column) => (
                <TableCell key={column.key} align={column.align}>
                  {column.key === "finding" ? (
                    <button
                      type="button"
                      className="focus-visible:ring-ring/55 max-w-full truncate rounded-sm align-middle outline-none focus-visible:ring-[3px]"
                    >
                      {finding.title}
                    </button>
                  ) : (
                    column.cell(finding)
                  )}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  ),
};

/** No rows: the header stays and one cell spans every column with the message. */
export const Empty: Story = {
  render: () => (
    <div className="w-282">
      <Table className="min-w-281.5">
        <TableCaption>Guardian findings</TableCaption>
        <FindingsHeader />
        <TableBody>
          <TableEmpty colSpan={columns.length}>
            <div className="flex flex-col items-center gap-1.5 py-14">
              <p className="text-title-md">Nothing needs you</p>
              <p className="text-muted-foreground">Guardian checked 12 GPUs 40 s ago.</p>
            </div>
          </TableEmpty>
        </TableBody>
      </Table>
    </div>
  ),
};

/**
 * A container narrower than the columns. The table keeps its column
 * widths and scrolls sideways inside its frame; the page does not scroll.
 */
export const NarrowContainer: Story = {
  render: () => (
    <div className="w-150">
      <FindingsTable rows={findings} />
    </div>
  ),
};

/**
 * A narrow container whose last column has a visually hidden heading
 * ("Action", read by screen readers only). The hidden text stays inside
 * the table's scrolling frame, so only the frame scrolls sideways: the
 * story canvas never gets a horizontal scrollbar. Scroll the table to the
 * end to check.
 */
export const HiddenHeadingInNarrowContainer: Story = {
  render: () => (
    <div className="w-100">
      <Table className="min-w-150">
        <TableCaption>Guardian findings</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Finding</TableHead>
            <TableHead className="w-30" align="right">
              At stake
            </TableHead>
            <TableHead className="w-24">
              <span className="sr-only">Action</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {findings.slice(0, 3).map((finding) => (
            <TableRow key={finding.title}>
              <TableCell>{finding.title}</TableCell>
              <TableCell align="right">{finding.atStake}</TableCell>
              <TableCell>
                <RowAction finding={finding} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  ),
};
