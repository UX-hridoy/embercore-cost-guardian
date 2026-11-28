import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { MetricStrip } from "./metric-strip";

/**
 * Stories use the figures of the review panel screens, at
 * the 510px the strip has inside a panel. The strip is not a Figma
 * component; it is the frame "Metric Strip" on each panel.
 */
const meta = {
  title: "Guardian/Metric Strip",
  component: MetricStrip,
  args: {
    metrics: [
      { label: "Wasted so far", value: "$214.20", tone: "wasted" },
      { label: "Max saving / day", value: "$214.88" },
      { label: "Confidence", value: "High" },
    ],
  },
  decorators: [
    (Story) => (
      <div className="bg-card box-content w-127.5 max-w-full rounded-xl p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MetricStrip>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** The idle finding in the review panel (02.1). Only the wasted figure is ember. */
export const IdleFinding: Story = {};

/** The budget finding's panel: three neutral figures. */
export const BudgetFinding: Story = {
  args: {
    metrics: [
      { label: "Spent", value: "$8,240.00" },
      { label: "Left of $10,000", value: "$1,760.00" },
      { label: "Runs out around", value: "Wed PM" },
    ],
  },
};

/** After the stop: the undo window as a figure. */
export const AfterStopping: Story = {
  args: {
    metrics: [
      { label: "Total wasted", value: "$214.20", tone: "wasted" },
      { label: "Max saving / day", value: "$214.88" },
      { label: "Undo window", value: "9:58" },
    ],
  },
};

/** With a name, the strip is a named group for screen readers. */
export const Named: Story = {
  args: { label: "Finding summary" },
};

/**
 * One figure longer than a third of the strip: it takes the room it needs
 * and the others share what is left. Nothing is cut off.
 */
export const UnevenShare: Story = {
  args: {
    metrics: [
      { label: "Wasted so far", value: "$214.20", tone: "wasted" },
      { label: "Max saving / day", value: "$214.88" },
      { label: "Confidence", value: "High", suffix: "· 5 of 5 signals" },
    ],
  },
};

/**
 * Figures too long to sit side by side: the last moves to a second row.
 * The line before the first figure of a row is not drawn.
 */
export const Wrapped: Story = {
  args: {
    metrics: [
      { label: "Wasted so far", value: "$12,480.40", tone: "wasted" },
      { label: "Spent", value: "$128,480.00" },
      { label: "Actions taken", value: "14", suffix: "· 12 approved, 2 automatic" },
    ],
  },
};

/** A narrow container (320px): the figures that do not fit move to the next row. */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
};
