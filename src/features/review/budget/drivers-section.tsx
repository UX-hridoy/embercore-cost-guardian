import { TickMeter } from "@/components/guardian/tick-meter/tick-meter";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { PanelSection } from "../parts/panel-section";
import type { DriversView } from "./budget-sections";

/*
 * Figma's drivers table (03.1) is the kit Table at a compact size: a 36px
 * header in the main text color, 44px rows and 16px side padding. The kit
 * Table has one size (40px and 52px, the findings table's); these classes
 * set the compact one until the kit has it (change request in the 5d report).
 * Each cell's 16px left padding is Figma's 16px gap between columns.
 */
const HEAD = "h-9 pr-0 pl-4 last:pr-4 text-foreground";
const CELL = "h-11 pr-0 pl-4 last:pr-4 py-0";

/**
 * "What is driving it" (03.1) and "What is still running" (03.4): each
 * running cluster with its share of the hourly spend, its cost per hour
 * and why it costs that, then the idle fix (C12). A real table, so a
 * screen reader reads each cell with its column; the tick meter is
 * decoration beside the readable share.
 */
export function DriversSection({ drivers }: { drivers: DriversView }) {
  return (
    <PanelSection heading={drivers.heading} meta={drivers.meta}>
      <Table className="min-w-115">
        <TableCaption>{drivers.heading}</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead className={HEAD}>Cluster</TableHead>
            <TableHead className={`${HEAD} w-22`}>Share</TableHead>
            <TableHead className={`${HEAD} w-34`}>Per hour</TableHead>
            <TableHead className={`${HEAD} w-34`}>Note</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {drivers.rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell className={`${CELL} text-foreground`}>{row.name}</TableCell>
              <TableCell className={CELL}>
                <TickMeter
                  value={row.percent}
                  tone={row.tone}
                  className="h-4 w-18"
                  label={`${row.name}, share of hourly spend`}
                  valueText={`${Math.round(row.percent)}% of the hourly spend`}
                />
              </TableCell>
              <TableCell className={`${CELL} text-mono-sm text-foreground`}>
                {row.perHour}
              </TableCell>
              <TableCell className={`${CELL} text-caption text-muted-foreground`}>
                {row.note}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {drivers.note ? <p className="text-caption text-muted-foreground">{drivers.note}</p> : null}
    </PanelSection>
  );
}
