"use client";

import { StateMessage } from "@/components/guardian/state-message/state-message";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

import type { EmptyMessage, FindingRowView, FindingTab } from "../model/finding-rows";
import { columnsForTab, type CellContext } from "./finding-columns";

type FindingsTableProps = {
  tab: FindingTab;
  rows: FindingRowView[];
  caption: string;
  /** What the table says when the tab has no rows. */
  empty: EmptyMessage;
  context: CellContext;
};

/**
 * One page of findings in the kit Table, with the columns of its tab. Its
 * smallest width is the sum of the fixed columns plus 240px for "Finding":
 * 1126px wide, 906px below 1280px where two columns drop. Narrower, it
 * scrolls inside its frame. With no rows it shows the tab's State Message.
 */
export function FindingsTable({ tab, rows, caption, empty, context }: FindingsTableProps) {
  const columns = columnsForTab(tab);
  return (
    <Table className="min-w-226.5 xl:min-w-281.5">
      <TableCaption>{caption}</TableCaption>
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead
              key={column.key}
              align={column.align}
              className={cn(column.width, column.visibility)}
            >
              {column.headingHidden ? (
                <span className="sr-only">{column.heading}</span>
              ) : (
                column.heading
              )}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 ? (
          <TableEmpty colSpan={columns.length}>
            <StateMessage title={empty.title} detail={empty.detail} className="h-55" />
          </TableEmpty>
        ) : (
          rows.map((row) => (
            <TableRow key={row.id}>
              {columns.map((column) => (
                <TableCell key={column.key} align={column.align} className={column.visibility}>
                  {column.cell(row, context)}
                </TableCell>
              ))}
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
