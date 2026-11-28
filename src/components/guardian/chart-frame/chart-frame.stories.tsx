import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useRef } from "react";

import { ChartFrame, describePoint, type ChartPointWords } from "./chart-frame";
import { useActivePoint } from "./use-active-point";

/**
 * Not a Figma component: the shared behavior of the two charts, shown here
 * around a stand-in drawing of five blocks. Point at a block, or Tab to the
 * picture and use the arrow keys, Home, End and Escape.
 *
 * The real charts are "Guardian/Idle Timeline Chart" and "Guardian/Spend
 * Chart".
 */
const points: ChartPointWords[] = [
  { when: "Mon 17 Nov", value: "$212.40", detail: "0.6× the daily pace" },
  { when: "Tue 18 Nov", value: "$286.10", detail: "0.9× the daily pace" },
  { when: "Wed 19 Nov", value: "$301.75", detail: "0.9× the daily pace" },
  { when: "Thu 20 Nov", value: "$748.80", detail: "2.2× the daily pace" },
  { when: "Fri 21 Nov", value: "No reading" },
];

/** The width of the stand-in drawing and of one of its blocks. */
const WIDTH = 320;
const BLOCK = WIDTH / points.length;

function Example({ rows }: { rows: ChartPointWords[] }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const active = useActivePoint({
    count: rows.length,
    width: WIDTH,
    indexAt: (x) => (x >= 0 && x < rows.length * BLOCK ? Math.floor(x / BLOCK) : null),
    describe: (index) => {
      const row = rows[index];
      return row ? describePoint(row) : "";
    },
  });

  return (
    <ChartFrame
      label="Daily spend, 17 to 21 November"
      summary="Spend stayed under the pace until Thursday, when it reached 2.2 times the pace. Friday has no reading."
      points={rows}
      active={active}
      anchor={
        active.index === null
          ? null
          : { left: active.index * BLOCK, right: (active.index + 1) * BLOCK, y: 48 }
      }
      tooltipGap={8}
      frameRef={frameRef}
    >
      <div className="flex h-24 w-80 gap-1">
        {rows.map((row, index) => (
          <span
            key={row.when}
            className={index === active.index ? "bg-data-primary flex-1" : "bg-data-muted flex-1"}
          />
        ))}
      </div>
    </ChartFrame>
  );
}

const meta = {
  title: "Guardian/Chart Frame",
  component: Example,
  args: { rows: points },
} satisfies Meta<typeof Example>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Five points. The tooltip goes right of the block, or left when the right has no room. */
export const Default: Story = {};

/** No points: still one named image, with no table and nothing to walk. */
export const NoPoints: Story = {
  args: { rows: [] },
};
