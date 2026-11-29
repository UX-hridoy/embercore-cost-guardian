import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Which side of its column a head or cell hugs. Amounts hug the right. */
type TableAlign = "left" | "right";

const alignClass: Record<TableAlign, string> = {
  left: "text-left",
  right: "text-right",
};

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
 * This is the shell only: sorting, filtering, selection and paging belong
 * to the screen.
 */
function Table({ className, ...props }: ComponentProps<"table">) {
  return (
    <div
      data-slot="table-container"
      className="border-border relative w-full overflow-x-auto rounded-md border"
    >
      <table
        data-slot="table"
        className={cn("w-full table-fixed border-separate border-spacing-0 text-sm", className)}
        {...props}
      />
    </div>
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

/** The body: holds the data rows. The last row has no line under it. */
function TableBody({ className, ...props }: ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn(
        "[&>tr:last-child>[data-slot=table-cell]]:border-b-0 [&>tr:last-child>[data-slot=table-cell]]:pb-2",
        className,
      )}
      {...props}
    />
  );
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
 * A column heading: 40px high, the small-caps label style in the muted
 * text color, 8px of side padding. Give it the column's width with a
 * `w-*` class; this is the only place a column width is set. The 1px of
 * top padding balances the 1px line below, so the label sits in the middle
 * of the full 40px as in Figma.
 *
 * For a column that needs no visible heading (the action buttons), keep
 * the heading and hide its text with `<span className="sr-only">`.
 */
function TableHead({ className, align = "left", scope = "col", ...props }: TableHeadProps) {
  return (
    <th
      data-slot="table-head"
      scope={scope}
      className={cn(
        "border-border text-muted-foreground text-label-caps h-10 truncate border-b px-2 pt-px align-middle",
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
 * A body cell: 52px high with 8px of padding and a `border` line below.
 * Figma draws that line inside the cell, so the bottom padding here is
 * 7px plus the 1px line; a 36px button then still fits a 52px row.
 * It holds text (14/20), a `Badge`, a `Button` or a small component.
 * Text that is wider than the column is cut off with an ellipsis; show
 * the full text in a `Tooltip` when that can happen.
 *
 * A badge is never shortened to an ellipsis. One that is a few pixels
 * wider than the column's text area reaches into the cell's padding, as
 * Figma draws the "Budget" badge in the 90px Type column.
 */
function TableCell({ className, align = "left", ...props }: TableCellProps) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "border-border h-13 truncate border-b p-2 pb-1.75 align-middle [&>[data-slot=badge]]:flex",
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
