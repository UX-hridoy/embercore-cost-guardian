/**
 * The Activity log as a CSV file (decision 79): exactly the rows of the
 * current view, newest first, one per line. Pure functions, so every rule
 * below is tested without a browser.
 *
 * - Columns: Date, Time (UTC, 24-hour), Actor, Event, Message, Detail,
 *   Amount (as the page shows it) and Link (the finding's full address).
 * - RFC 4180: a field with a comma, a double quote or a line break is
 *   wrapped in double quotes, with quotes inside doubled. Lines end in CRLF.
 * - A UTF-8 byte-order mark starts the file, so Excel reads "−" correctly.
 * - Formula safety: a cell starting with =, +, -, @, a tab or a carriage
 *   return gets a leading ' so a spreadsheet shows it as text instead of
 *   running it. Messages and names in the log are not ours to trust.
 */
import type { ActivityEvent } from "@/api";

import { formatClock, formatIsoDate } from "../../shared/format";
import type { ActivityFilters, PeriodFilter } from "../model/filters";
import { findingHref, logItem } from "../model/log-view";

/** The header row, in column order. */
export const CSV_COLUMNS = [
  "Date",
  "Time",
  "Actor",
  "Event",
  "Message",
  "Detail",
  "Amount",
  "Link",
] as const;

/** The byte-order mark that tells Excel the file is UTF-8. */
export const BYTE_ORDER_MARK = "﻿";

/** RFC 4180's line ending. */
const CRLF = "\r\n";

/** The first characters a spreadsheet would read as the start of a formula. */
const FORMULA_START = /^[=+\-@\t\r]/;

/** Makes a cell safe to open in a spreadsheet: "=SUM(A1)" becomes "'=SUM(A1)". */
export function neutralizeFormula(text: string): string {
  return FORMULA_START.test(text) ? `'${text}` : text;
}

/** One field as RFC 4180 writes it, quoted only when it has to be. */
export function csvField(text: string): string {
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** One line: every cell made formula-safe, then quoted. */
const csvLine = (cells: readonly string[]) =>
  cells.map((cell) => csvField(neutralizeFormula(cell))).join(",");

/** Who acted, as the file names them: "Guardian", "System" or the person's email. */
function actorName(actor: ActivityEvent["actor"]): string {
  if (actor === "guardian") return "Guardian";
  if (actor === "system") return "System";
  return actor;
}

/**
 * One event as the file's cells, in column order. The amount is the same
 * text the page shows ("−$8.97/hr"); the link is absolute, built on the
 * address the app is served from (`origin`, "https://app.example.com").
 */
export function activityCsvCells(event: ActivityEvent, origin: string): string[] {
  const item = logItem(event);
  return [
    formatIsoDate(event.timestamp),
    formatClock(event.timestamp),
    actorName(event.actor),
    event.kind,
    event.message,
    event.detail ?? "",
    item.amount ?? "",
    event.refs.insightId ? `${origin}${findingHref(event.refs.insightId)}` : "",
  ];
}

/** The whole file: the byte-order mark, the header and one line per event, each ending in CRLF. */
export function activityCsv(events: readonly ActivityEvent[], origin: string): string {
  const lines = [csvLine(CSV_COLUMNS), ...events.map((e) => csvLine(activityCsvCells(e, origin)))];
  return BYTE_ORDER_MARK + lines.map((line) => line + CRLF).join("");
}

/** The period as the file name writes it. */
const PERIOD_SLUGS: Record<PeriodFilter, string> = {
  today: "today",
  "7d": "last-7-days",
  month: "this-month",
};

/** The file's name: "cost-guardian-activity-system-this-month.csv". */
export function exportFileName(filters: ActivityFilters): string {
  return `cost-guardian-activity-${filters.who}-${PERIOD_SLUGS[filters.period]}.csv`;
}
