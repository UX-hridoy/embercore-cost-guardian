import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { SignalSparkline } from "./signal-sparkline";

/**
 * Stories mirror the Figma Signal Sparkline (Trend: Dropped, Steady) and
 * add the cases only real data has: no readings, one reading, missing
 * readings, an uneven split and another width.
 *
 * Figma draws 18 ticks: 9 before the job ended and 9 after.
 */
const busyThenIdle = [92, 90, 94, 91, 93, 90, 92, 94, 91, 4, 4, 3, 4, 4, 5, 4, 4, 4];
const stillBusy = [92, 90, 94, 91, 93, 90, 92, 94, 91, 88, 93, 90, 92, 89, 94, 91, 90, 92];

const meta = {
  title: "Guardian/Signal Sparkline",
  component: SignalSparkline,
  args: {
    values: busyThenIdle,
    trend: "dropped",
    max: 100,
    label: "GPU use, last 48 hours: 4% since the job ended",
  },
  argTypes: {
    trend: { control: "inline-radio", options: ["dropped", "steady"] },
  },
} satisfies Meta<typeof SignalSparkline>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** The signal fell quiet when the job ended: GPU use in the main scenario. */
export const Dropped: Story = {};

/** The signal is still active: network in the medium-confidence finding. */
export const Steady: Story = {
  args: {
    values: stillBusy,
    trend: "steady",
    label: "Network, last 48 hours: still active",
  },
};

/** Every reading the same: a level row of ticks. 4% on a scale of 100 stays low. */
export const Flat: Story = {
  args: {
    values: Array.from({ length: 18 }, () => 4),
    label: "GPU use, last 48 hours: 4% throughout",
  },
};

/** All zero: every tick keeps its 2px mark. */
export const AllZero: Story = {
  args: {
    values: Array.from({ length: 18 }, () => 0),
    label: "GPU use, last 48 hours: 0% throughout",
  },
};

/** No readings yet: nothing is drawn, and the label says so. */
export const Empty: Story = {
  args: { values: [], label: "GPU use: no readings yet" },
};

/** One reading: one tick. */
export const OnePoint: Story = {
  args: { values: [40], trend: "steady", label: "GPU use: 40% at the first reading" },
};

/** Readings that are missing leave a gap; negative ones count as 0. */
export const MissingReadings: Story = {
  args: {
    values: [
      92,
      90,
      Number.NaN,
      Number.NaN,
      93,
      90,
      92,
      94,
      91,
      4,
      -3,
      3,
      4,
      Number.NaN,
      5,
      4,
      4,
      4,
    ],
    label: "GPU use, last 48 hours: 4% since the job ended, 3 readings missing",
  },
};

/** The job ended 12 readings in, so the split is not in the middle. */
export const UnevenSplit: Story = {
  args: { splitAt: 12, values: [...stillBusy.slice(0, 12), 4, 4, 3, 4, 5, 4] },
};

/** Twice as wide: the same ticks, spread out, still 2px each. */
export const Wide: Story = {
  args: { className: "w-36" },
};

/** Both Figma variants side by side. */
export const Trends: Story = {
  render: () => (
    <div className="flex gap-8">
      <SignalSparkline
        values={busyThenIdle}
        trend="dropped"
        max={100}
        label="GPU use, last 48 hours: 4% since the job ended"
      />
      <SignalSparkline
        values={stillBusy}
        trend="steady"
        max={100}
        label="Network, last 48 hours: still active"
      />
    </div>
  ),
};
