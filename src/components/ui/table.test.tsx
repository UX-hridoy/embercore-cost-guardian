import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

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

type ExampleProps = {
  onReview?: () => void;
  empty?: boolean;
};

function Example({ onReview, empty = false }: ExampleProps) {
  return (
    <Table>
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
        {empty ? (
          <TableEmpty colSpan={3}>Nothing needs you</TableEmpty>
        ) : (
          <>
            <TableRow>
              <TableCell>3 H100s look idle</TableCell>
              <TableCell align="right">$214.20</TableCell>
              <TableCell>
                <button type="button" onClick={onReview}>
                  Review
                </button>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell>Pause rule set at 95%</TableCell>
              <TableCell align="right">$9,500 trigger</TableCell>
              <TableCell>
                <button type="button">More</button>
              </TableCell>
            </TableRow>
          </>
        )}
      </TableBody>
    </Table>
  );
}

describe("Table", () => {
  it("is a real table named by its caption", () => {
    render(<Example />);

    const table = screen.getByRole("table", { name: "Guardian findings" });
    expect(table).toHaveAttribute("data-slot", "table");
    expect(table.parentElement).toHaveAttribute("data-slot", "table-container");
    expect(screen.getByText("Guardian findings")).toHaveClass("sr-only");
  });

  it("makes its scrolling frame the positioning context, so hidden headings stay inside it", () => {
    render(<Example />);

    const container = screen.getByRole("table").parentElement;
    expect(container).toHaveClass("relative", "overflow-x-auto");
    // The visually hidden "Action" heading is placed against this frame, not the page.
    expect(screen.getByText("Action")).toHaveClass("sr-only");
    expect(container).toContainElement(screen.getByText("Action"));
  });

  it("can be named with aria-label instead of a caption", () => {
    render(
      <Table aria-label="Cost drivers">
        <TableBody>
          <TableRow>
            <TableCell>training-cluster-2</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );

    expect(screen.getByRole("table", { name: "Cost drivers" })).toBeInTheDocument();
  });

  it("marks every heading as a column header, including one with hidden text", () => {
    render(<Example />);

    const headings = screen.getAllByRole("columnheader");
    expect(headings.map((heading) => heading.textContent)).toEqual([
      "Finding",
      "At stake",
      "Action",
    ]);
    for (const heading of headings) {
      expect(heading).toHaveAttribute("scope", "col");
      expect(heading).toHaveAttribute("data-slot", "table-head");
    }
    expect(screen.getByRole("columnheader", { name: "Action" })).toBeInTheDocument();
  });

  it("lists a header row and one row per record, each cell in its column", () => {
    render(<Example />);

    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(3);
    const cells = within(rows[1] as HTMLElement).getAllByRole("cell");
    expect(cells.map((cell) => cell.textContent)).toEqual([
      "3 H100s look idle",
      "$214.20",
      "Review",
    ]);
  });

  it("aligns a heading and its cells to the right when asked", () => {
    render(<Example />);

    expect(screen.getByRole("columnheader", { name: "At stake" })).toHaveClass("text-right");
    expect(screen.getByRole("cell", { name: "$214.20" })).toHaveClass("text-right");
    expect(screen.getByRole("columnheader", { name: "Finding" })).toHaveClass("text-left");
    expect(screen.getByRole("cell", { name: "3 H100s look idle" })).toHaveClass("text-left");
  });

  it("takes a column width on the heading only", () => {
    render(<Example />);

    expect(screen.getByRole("columnheader", { name: "At stake" })).toHaveClass("w-30");
    expect(screen.getByRole("cell", { name: "$214.20" })).not.toHaveClass("w-30");
    expect(screen.getByRole("table")).toHaveClass("table-fixed");
  });

  it("keeps rows out of the Tab order and reaches the button inside them", async () => {
    const user = userEvent.setup();
    const onReview = vi.fn();
    render(<Example onReview={onReview} />);

    for (const row of screen.getAllByRole("row")) {
      expect(row).not.toHaveAttribute("tabindex");
    }

    await user.tab();
    expect(screen.getByRole("button", { name: "Review" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onReview).toHaveBeenCalledOnce();

    await user.tab();
    expect(screen.getByRole("button", { name: "More" })).toHaveFocus();
  });

  it("shows an empty message in one cell across every column", () => {
    render(<Example empty />);

    const cell = screen.getByRole("cell", { name: "Nothing needs you" });
    expect(cell).toHaveAttribute("colspan", "3");
    expect(cell.parentElement).toHaveAttribute("data-slot", "table-empty");
    expect(screen.getAllByRole("columnheader")).toHaveLength(3);
  });

  it("merges a className passed to any part", () => {
    render(
      <Table className="min-w-200" aria-label="Findings">
        <TableBody>
          <TableRow className="bg-card">
            <TableCell className="p-0">training-cluster-2</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );

    expect(screen.getByRole("table")).toHaveClass("min-w-200", "w-full");
    expect(screen.getByRole("row")).toHaveClass("bg-card");
    const cell = screen.getByRole("cell");
    expect(cell).toHaveClass("p-0");
    expect(cell).not.toHaveClass("p-2");
  });
});
