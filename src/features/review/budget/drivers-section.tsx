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
      <Table size="compact" className="min-w-115">
        <TableCaption>{drivers.heading}</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Cluster</TableHead>
            <TableHead className="w-22">Share</TableHead>
            <TableHead className="w-34">Per hour</TableHead>
            <TableHead className="w-34">Note</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {drivers.rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="text-foreground">{row.name}</TableCell>
              <TableCell>
                <TickMeter
                  value={row.percent}
                  tone={row.tone}
                  className="h-4 w-18"
                  label={`${row.name}, share of hourly spend`}
                  valueText={`${Math.round(row.percent)}% of the hourly spend`}
                />
              </TableCell>
              <TableCell className="text-mono-sm text-foreground">{row.perHour}</TableCell>
              <TableCell className="text-caption text-muted-foreground">{row.note}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {drivers.note ? <p className="text-caption text-muted-foreground">{drivers.note}</p> : null}
    </PanelSection>
  );
}
