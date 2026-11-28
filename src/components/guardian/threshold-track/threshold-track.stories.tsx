import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ThresholdTrack } from "./threshold-track";

/**
 * Stories mirror the Figma Threshold Track as used in the Budget card on
 * the Guardrails page (04.1), at its 519px, and then every edge case the
 * settings can produce. Figma draws the markers at 80% and 95% only.
 */
const meta = {
  title: "Guardian/Threshold Track",
  component: ThresholdTrack,
  args: {
    spent: 8240,
    budget: 10000,
    warn: { percent: 80, label: "Warn 80%" },
    pause: { percent: 95, label: "Pause 95%" },
    startLabel: "$0",
    endLabel: "$10,000 · Hard stop off",
    label: "Budget used",
    valueText: "82% of $10,000 used; warns at 80%, proposes a pause at 95%",
  },
  decorators: [
    (Story) => (
      <div className="bg-card w-142 rounded-xl p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ThresholdTrack>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** The Guardrails screen: $8,240 of $10,000, warning at 80%, a pause proposed at 95%. */
export const Default: Story = {};

/** After the limit is raised to $14,000 (screen 04.3): 59% used. */
export const LimitRaised: Story = {
  args: {
    budget: 14000,
    endLabel: "$14,000 · Hard stop off",
    valueText: "59% of $14,000 used; warns at 80%, proposes a pause at 95%",
  },
};

/** Two lines close together: the warn label moves left so the labels never overlap. */
export const CloseThresholds: Story = {
  args: {
    warn: { percent: 90, label: "Warn 90%" },
    valueText: "82% of $10,000 used; warns at 90%, proposes a pause at 95%",
  },
};

/** Both rules at the same place: one line, both labels side by side. */
export const EqualThresholds: Story = {
  args: {
    warn: { percent: 95, label: "Warn 95%" },
    valueText: "82% of $10,000 used; warns and proposes a pause at 95%",
  },
};

/** A line at 0% and one at 100%: both stay inside the track, and the left label is not cut. */
export const ThresholdsAtTheEnds: Story = {
  args: {
    warn: { percent: 0, label: "Warn 0%" },
    pause: { percent: 100, label: "Pause 100%" },
    valueText: "82% of $10,000 used; warns at 0%, proposes a pause at 100%",
  },
};

/** A rule that is switched off has no line and no label. */
export const PauseOff: Story = {
  args: {
    pause: undefined,
    valueText: "82% of $10,000 used; warns at 80%",
  },
};

/** No rules at all: only the meter and its end labels. */
export const NoThresholds: Story = {
  args: {
    warn: undefined,
    pause: undefined,
    valueText: "82% of $10,000 used",
  },
};

/** Spending past the budget fills the track and stops at its end. */
export const OverBudget: Story = {
  args: {
    spent: 11350,
    endLabel: "$10,000 · Hard stop off",
    valueText:
      "$11,350 spent, $1,350 over the $10,000 budget; warns at 80%, proposes a pause at 95%",
  },
};

/** Nothing spent yet: an empty track. */
export const NothingSpent: Story = {
  args: { spent: 0, valueText: "$0 of $10,000 used; warns at 80%, proposes a pause at 95%" },
};

/** In a narrow space (the 1024px dashboard) the labels still keep clear of each other. */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div className="w-60">
        <Story />
      </div>
    ),
  ],
};
