import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fireEvent, within } from "storybook/test";

import { Card } from "@/components/guardian/card/card";
import { Skeleton } from "@/components/guardian/skeleton/skeleton";

import { IdleTimelineChart, type IdleTimelinePoint } from "./idle-timeline-chart";

/**
 * Stories mirror the Figma Idle Timeline Chart (State: Idle, Busy) and add
 * the cases only real data has.
 *
 * Sample data: 48 hours from Saturday 08:00 to Monday 08:00 (UTC) for the
 * 3 H100s of training-cluster-2, at $8.97 an hour. Figma draws 72 ticks at
 * 504px, so the main stories use 72 readings, one per 40 minutes: 91% while
 * the job ran, 4% since it ended on Sunday at 08:10.
 *
 * The formatting below stands in for the data layer; the component itself
 * never formats a date or an amount.
 */
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const START = Date.UTC(2026, 10, 21, 8);
const END = START + 48 * HOUR;
const JOB_ENDED = START + 24 * HOUR + 10 * MINUTE;
const HOURLY_RATE = 8.97;

const formatWhen = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

function reading(time: number, value: number | null, minutes: number): IdleTimelinePoint {
  const billed = ((HOURLY_RATE * minutes) / 60).toFixed(2);
  return {
    time,
    value,
    when: formatWhen.format(time).replace(",", ""),
    valueText: value === null ? "No reading" : `GPU use ${value}%`,
    detail: minutes === 60 ? `Billed $${billed} this hour` : `Billed $${billed} in ${minutes} min`,
  };
}

/** Evenly spaced readings across the 48 hours. */
function series(count: number, valueAt: (time: number, index: number) => number | null) {
  const step = (END - START) / count;
  return Array.from({ length: count }, (_, index) => {
    const time = START + index * step;
    return reading(time, valueAt(time, index), step / MINUTE);
  });
}

const busyThenIdle = series(72, (time) => (time + 40 * MINUTE <= JOB_ENDED ? 91 : 4));
// The 40 minutes in which the job ended are part work, part idle.
const idleSample = busyThenIdle.map((point) =>
  point.time < JOB_ENDED && point.time + 40 * MINUTE > JOB_ENDED
    ? reading(point.time, 26, 40)
    : point,
);
const busySample = series(72, () => 91);
const noisy = [92, 90, 94, 91, 93, 88, 95, 90, 86, 93, 91, 94];
const realistic = series(72, (time, index) =>
  time < JOB_ENDED ? (noisy[index % noisy.length] ?? 91) : index % 5 === 0 ? 3 : 4,
);

const idleArgs = {
  points: idleSample,
  start: START,
  end: END,
  idleSince: JOB_ENDED,
  markerLabel: "Job ended · Sun 08:10",
  idleLabel: "Idle and billed · 24 h",
  startLabel: "Sat 08:00",
  endLabel: "Now",
  label: "GPU use of training-cluster-2, last 48 hours",
  summary:
    "GPU use fell from about 91% to 4% on Sunday at 08:10 and has stayed there for 24 hours.",
};

const meta = {
  title: "Guardian/Idle Timeline Chart",
  component: IdleTimelineChart,
  args: idleArgs,
  // Each story sits in a box of the designed 504px unless it names another width.
  decorators: [
    (Story, { parameters }) => (
      <div className={typeof parameters.box === "string" ? parameters.box : "w-126"}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof IdleTimelineChart>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. Point at a tick, or Tab to the chart and use the arrow keys. */
export const Playground: Story = {};

/** Figma "State=Idle": work, the marker where the job ended, then 24 idle hours in ember. */
export const Idle: Story = {};

/** Figma "State=Busy": no marker; the last four readings are the brighter "now". */
export const Busy: Story = {
  args: {
    points: busySample,
    idleSince: undefined,
    markerLabel: undefined,
    idleLabel: undefined,
    summary: "GPU use has been about 91% for the last 48 hours.",
  },
};

/** Board 06.2, "pointing at an hour": the hover line and the dark tooltip to its left. */
export const PointingAtAnHour: Story = {
  decorators: [
    (Story) => (
      <Card className="px-6 py-12">
        <div className="w-126">
          <Story />
        </div>
      </Card>
    ),
  ],
  parameters: { box: "w-auto" },
  play: async ({ canvasElement }) => {
    const chart = within(canvasElement).getByRole("img");
    const box = chart.getBoundingClientRect();
    await fireEvent.pointerMove(chart, { clientX: box.left + 380, clientY: box.top + 60 });
  },
};

/** Readings that move a little, as real ones do. */
export const RealisticData: Story = {
  args: { points: realistic },
};

/** One reading per hour, as the tooltip on board 06.2 words it: 48 ticks, further apart. */
export const Hourly: Story = {
  args: {
    points: series(48, (time) => (time + HOUR <= JOB_ENDED ? 91 : time < JOB_ENDED ? 26 : 4)),
  },
};

/** No readings yet: the empty plot, its baseline and the axis. */
export const NoPoints: Story = {
  args: {
    points: [],
    idleSince: undefined,
    markerLabel: undefined,
    idleLabel: undefined,
    summary: "No readings yet for the last 48 hours.",
  },
};

/** One reading: one tick. */
export const OnePoint: Story = {
  args: {
    points: [reading(END - HOUR, 88, 60)],
    idleSince: undefined,
    markerLabel: undefined,
    idleLabel: undefined,
    summary: "One reading so far: GPU use 88% in the last hour.",
  },
};

/** Every reading the same: a level row of ticks. */
export const AllEqual: Story = {
  args: {
    points: series(72, () => 50),
    idleSince: undefined,
    markerLabel: undefined,
    idleLabel: undefined,
    summary: "GPU use has been 50% for the last 48 hours.",
  },
};

/** All zero: every tick keeps its 4px mark. */
export const AllZero: Story = {
  args: {
    points: series(72, () => 0),
    idleSince: START,
    markerLabel: "Started · Sat 08:00",
    idleLabel: "Idle and billed · 48 h",
    summary: "GPU use has been 0% for the whole 48 hours.",
  },
};

/** Missing readings leave a gap, not a tick at zero. They can still be inspected. */
export const MissingReadings: Story = {
  args: {
    points: idleSample.map((point, index) =>
      (index >= 10 && index < 16) || index === 50 ? reading(point.time, null, 40) : point,
    ),
    summary:
      "GPU use fell from about 91% to 4% on Sunday at 08:10. 7 readings are missing, 6 of them on Saturday afternoon.",
  },
};

/** Readings at uneven times stay where they belong in time. */
export const UnevenTimes: Story = {
  args: {
    points: [0, 1, 2, 3, 5, 8, 13, 21, 22, 23, 24.5, 25, 30, 31, 32, 40, 46, 47.5].map((hours) =>
      reading(START + hours * HOUR, START + hours * HOUR < JOB_ENDED ? 91 : 4, 60),
    ),
  },
};

/** Readings above the scale stop at the top; negative ones count as 0. */
export const AboveScale: Story = {
  args: {
    points: busySample.map((point, index) =>
      index % 9 === 0
        ? { ...point, value: 140, valueText: "GPU use 140%" }
        : index % 9 === 4
          ? { ...point, value: -5, valueText: "GPU use -5%" }
          : point,
    ),
    idleSince: undefined,
    markerLabel: undefined,
    idleLabel: undefined,
  },
};

/** Idle for 6 hours: the marker label moves left of the line, and the idle label has no room. */
export const IdleJustStarted: Story = {
  args: {
    points: series(72, (time) => (time < END - 6 * HOUR ? 91 : 4)),
    idleSince: END - 6 * HOUR,
    markerLabel: "Job ended · Mon 02:00",
    idleLabel: "Idle and billed · 6 h",
    summary:
      "GPU use fell from about 91% to 4% on Monday at 02:00 and has stayed there for 6 hours.",
  },
};

/** Idle from the very start of the window: the marker stands at the left edge. */
export const IdleAllAlong: Story = {
  args: {
    points: series(72, () => 4),
    idleSince: START - 12 * HOUR,
    markerLabel: "Job ended · Fri 20:00",
    idleLabel: "Idle and billed · 60 h",
    summary: "GPU use has been about 4% for the whole 48 hours.",
  },
};

/** 240px wide: ticks touch, labels stay inside. */
export const Narrow: Story = {
  parameters: { box: "w-60" },
};

/** 918px wide, as on the 1024px dashboard: the same 4px ticks, further apart. */
export const Wide: Story = {
  parameters: { layout: "padded", box: "w-229.5" },
};

/** While the card loads, a Skeleton block of the chart's size stands in (screen 01.3). */
export const Loading: Story = {
  render: () => <Skeleton shape="block" className="h-45 w-full" />,
};
