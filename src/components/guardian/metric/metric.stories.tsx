import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Metric } from "./metric";

/**
 * Stories mirror the Figma Metric: every Tone, and the optional suffix. The
 * text is taken from the screens.
 */
const meta = {
  title: "Guardian/Metric",
  component: Metric,
  args: { label: "Saves up to, per day", value: "$214.88", tone: "neutral" },
  argTypes: {
    tone: { control: "select", options: ["neutral", "wasted", "danger"] },
  },
} satisfies Meta<typeof Metric>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** The everyday figure. */
export const Neutral: Story = {
  args: { label: "Spent", value: "$8,240.00" },
};

/** Ember, only for wasted money. The label says so in words. */
export const Wasted: Story = {
  args: { label: "Wasted so far", value: "$214.20", tone: "wasted" },
};

/** Red, only for a failure or an overrun. */
export const Danger: Story = {
  args: { label: "Over by", value: "$12.40", tone: "danger" },
};

/** A short note after the figure, on its baseline. */
export const WithSuffix: Story = {
  args: { label: "Confidence", value: "High", suffix: "· 5 of 5 signals" },
};

/** The three figures of the "Idle GPUs" zone card on the dashboard. */
export const IdleZone: Story = {
  render: () => (
    <div className="flex gap-10">
      <Metric label="Wasted so far" value="$214.20" tone="wasted" />
      <Metric label="Saves up to, per day" value="$214.88" />
      <Metric label="Confidence" value="High" suffix="· 5 of 5 signals" />
    </div>
  ),
};

/** The three figures of the "Spend" zone card on the dashboard. */
export const SpendZone: Story = {
  render: () => (
    <div className="flex gap-10">
      <Metric label="Spent" value="$8,240.00" />
      <Metric label="Left of $10,000" value="$1,760.00" />
      <Metric label="Today · 2.2× pace" value="$251.68" />
    </div>
  ),
};

/** The largest amounts on the stress-test screen. Nothing wraps. */
export const LargeAmounts: Story = {
  render: () => (
    <div className="flex gap-10">
      <Metric label="Wasted so far" value="$12,480.40" tone="wasted" />
      <Metric label="Spent" value="$128,480.00" />
      <Metric label="Actions taken" value="14" suffix="· 12 approved, 2 automatic" />
    </div>
  ),
};
