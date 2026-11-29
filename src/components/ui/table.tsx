"use client";

import { createContext, useContext, type ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Which side of its column a head or cell hugs. Amounts hug the right. */
type TableAlign = "left" | "right";

const alignClass: Record<TableAlign, string> = {
  left: "text-left",
  right: "text-right",
};

/**
 * How dense the table is. `default` is the findings table on the
 * dashboard (01.1). `compact` is the smaller table inside the review
 * panel (the drivers table in 03.1).
 */
type TableSize = "default" | "compact";

/**
 * Hands the table's size down to its heads, cells and body, so it is set
 * once on `Table` and never repeated on each part.
 */
const TableSizeContext = createContext<TableSize>("default");

/**
 * A data table, as drawn for the findings table on the dashboard (01.1):
 * a frame with a 1px `border` outline and 8px corners, a 40px header row
 * and 52px body rows.
 *
 * It is real table markup (`table`, `thead`, `tbody`, `tr`, `th`, `td`),
 * so a screen reader can read a cell together with its column heading.
 * Name every table: put a `TableCaption` first inside it, or pass
 * `aria-label`.
 *
 * Column widths are set once, on the `TableHead` of each column (for
 * example `className="w-40"`), and the body cells follow. The layout is
 * fixed: a column keeps its width whatever its cells hold, and text that
 * does not fit is cut off with an ellipsis. Never give a body cell a width.
 *
 * One column may be left without a width; it takes the room the others
 * leave. Then give the table a minimum width with a `min-w-*` class (the
 * sum of the columns at their designed size), so that column cannot be
 * squeezed to nothing. Below that width the table scrolls sideways inside
 * its frame; the page does not.
 *
 * The frame is also the positioning context (`relative`) for everything
 * inside it. Text hidden for screen readers (`sr-only`) is positioned
 * absolutely; without this it would be placed against an outer box,
 * outside the scrolling frame, and could make the whole page scroll
 * sideways.
 *
 * `size="compact"` draws the drivers table of the review panel (03.1):
 * a 36px header with its labels in the main text color, 44px rows divided
 * by the softer `border-subtle` line, and 16px between columns and at
 * both edges. The frame, the header fill and the corners stay the same.
 *
 * This is the shell only: sorting, filtering, selection and paging belong
 * to the screen.
 */
type TableProps = ComponentProps<"table"> & {
  /** How dense the table is: `default` (40px header, 52px rows) or `compact` (36px, 44px). */
  size?: TableSize;
};

function Table({ className, size = "default", ...props }: TableProps) {
  return (
    <TableSizeContext value={size}>
      <div
        data-slot="table-container"
        className="border-border relative w-full overflow-x-auto rounded-md border"
      >
        <table
          data-slot="table"
          data-size={size}
          className={cn("w-full table-fixed border-separate border-spacing-0 text-sm", className)}
          {...props}
        />
      </div>
    </TableSizeContext>
  );
}

/**
 * The table's name, read by screen readers before its contents. Hidden
 * from view, because on our screens the section heading above the table
 * already shows it.
 */
function TableCaption({ className, ...props }: ComponentProps<"caption">) {
  return <caption data-slot="table-caption" className={cn("sr-only", className)} {...props} />;
}

/** The header band: holds one `TableRow` of `TableHead` cells on the `muted` fill. */
function TableHeader({ className, ...props }: ComponentProps<"thead">) {
  return <thead data-slot="table-header" className={cn("bg-muted", className)} {...props} />;
}

/**
 * The last row has no line under it (the frame's outline closes the
 * table). Its line becomes padding instead, so the row keeps its height
 * and its content stays where the other rows have it.
 */
const bodySizeClass: Record<TableSize, string> = {
  default:
    "[&>tr:last-child>[data-slot=table-cell]]:border-b-0 [&>tr:last-child>[data-slot=table-cell]]:pb-2",
  compact:
    "[&>tr:last-child>[data-slot=table-cell]]:border-b-0 [&>tr:last-child>[data-slot=table-cell]]:pb-px",
};

/** The body: holds the data rows. The last row has no line under it. */
function TableBody({ className, ...props }: ComponentProps<"tbody">) {
  const size = useContext(TableSizeContext);
  return <tbody data-slot="table-body" className={cn(bodySizeClass[size], className)} {...props} />;
}

/**
 * One row. In the body it fills with `muted` while the pointer is over it.
 *
 * The fill is decoration only. A row is not a control: never put a click
 * handler on it, because a keyboard cannot reach it. When a row opens
 * something, put a real `Button` or link in one of its cells.
 */
function TableRow({ className, ...props }: ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "[tbody>&]:hover:bg-muted transition-colors motion-reduce:transition-none",
        className,
      )}
      {...props}
    />
  );
}

type TableHeadProps = ComponentProps<"th"> & {
  /** `right` for columns of amounts, so the heading sits over the figures. */
  align?: TableAlign;
};

/**
 * Default: 40px, muted label, 8px each side; the 1px of top padding
 * balances the 1px line below. Compact: 36px, label in the main text
 * color, and 16px on the left of every heading (Figma's gap between
 * columns) plus 16px on the right of the last one (the edge padding);
 * the label is centered in the 35px above the line, as Figma places it.
 */
const headSizeClass: Record<TableSize, string> = {
  default: "text-muted-foreground h-10 px-2 pt-px",
  compact: "text-foreground h-9 pr-0 pl-4 last:pr-4",
};

/**
 * A column heading in the small-caps label style, sized by the table's
 * `size` (see above). Give it the column's width with a `w-*` class; this
 * is the only place a column width is set. In a compact table the width
 * includes the heading's 16px left spacing (and the last column's 16px
 * right edge), so a 72px Figma column is `w-22`.
 *
 * For a column that needs no visible heading (the action buttons), keep
 * the heading and hide its text with `<span className="sr-only">`.
 */
function TableHead({ className, align = "left", scope = "col", ...props }: TableHeadProps) {
  const size = useContext(TableSizeContext);
  return (
    <th
      data-slot="table-head"
      scope={scope}
      className={cn(
        "border-border text-label-caps truncate border-b align-middle",
        headSizeClass[size],
        alignClass[align],
        className,
      )}
      {...props}
    />
  );
}

type TableCellProps = ComponentProps<"td"> & {
  /** `right` for amounts, matching the column's `TableHead`. */
  align?: TableAlign;
};

/**
 * Default: 52px with 8px padding and a `border` line; the bottom padding
 * is 7px plus the line. Compact: 44px with no vertical padding, so the
 * content is centered in the 43px above the softer `border-subtle` line,
 * and the same 16px side spacing as the compact heading.
 */
const cellSizeClass: Record<TableSize, string> = {
  default: "border-border h-13 p-2 pb-1.75",
  compact: "border-border-subtle h-11 py-0 pr-0 pl-4 last:pr-4",
};

/**
 * A body cell, sized by the table's `size` (see above). Figma draws the
 * line below inside the cell, so the cell's height includes it; a 36px
 * button still fits a default 52px row. It holds text (14/20), a
 * `Badge`, a `Button` or a small component.
 * Text that is wider than the column is cut off with an ellipsis; show
 * the full text in a `Tooltip` when that can happen.
 *
 * A badge is never shortened to an ellipsis. One that is a few pixels
 * wider than the column's text area reaches into the cell's padding, as
 * Figma draws the "Budget" badge in the 90px Type column.
 */
function TableCell({ className, align = "left", ...props }: TableCellProps) {
  const size = useContext(TableSizeContext);
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "truncate border-b align-middle [&>[data-slot=badge]]:flex",
        cellSizeClass[size],
        alignClass[align],
        className,
      )}
      {...props}
    />
  );
}

/**
 * The row shown when the table has no data: one cell across every column
 * with its content centered, and no hover fill. Pass the number of
 * columns as `colSpan` and the empty message as children.
 */
function TableEmpty({ className, ...props }: ComponentProps<"td">) {
  return (
    <tr data-slot="table-empty">
      <td className={cn("text-center align-middle whitespace-normal", className)} {...props} />
    </tr>
  );
}

export { Table, TableBody, TableCaption, TableCell, TableEmpty, TableHead, TableHeader, TableRow };
