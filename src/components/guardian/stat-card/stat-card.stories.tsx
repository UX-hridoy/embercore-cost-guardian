import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Flame, Gauge, ShieldCheck, Wallet } from "lucide-react";

import { StatCard } from "./stat-card";

/**
 * Stories mirror the Figma Stat Card (Tone: Neutral, Wasted) and the four
 * overview cards on the dashboard (01.1), at the 273px a card has there.
 */
const meta = {
  title: "Guardian/Stat Card",
  component: StatCard,
  args: {
    tone: "neutral",
    icon: Wallet,
    value: "$8,240.00",
    unit: "of $10,000",
    caption: "Budget used · 82%",
    note: "runs out Wed PM",
    meter: { value: 82, label: "Budget used", valueText: "82% of budget used" },
  },
  argTypes: {
    tone: { control: "inline-radio", options: ["neutral", "wasted"] },
    icon: { control: false },
  },
  render: (args) => (
    <div className="w-68.25">
      <StatCard {...args} />
    </div>
  ),
} satisfies Meta<typeof StatCard>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** Budget used: the everyday card, with a unit after the figure. */
export const Neutral: Story = {};

/** Wasted right now: the figure, the icon and the meter turn ember, and the caption says "Wasted". */
export const Wasted: Story = {
  args: {
    tone: "wasted",
    icon: Flame,
    value: "$214.20",
    unit: undefined,
    caption: "Wasted right now · 3 idle GPUs",
    note: "+$8.97/hr",
    meter: { value: 30, label: "Idle GPUs", valueText: "3 of 12 GPUs idle" },
  },
};

/** A change since last month: the note carries its sign, so direction does not depend on color. */
export const WithTrendNote: Story = {
  args: {
    icon: ShieldCheck,
    value: "$1,240.00",
    unit: undefined,
    caption: "Saved this month · 14 actions",
    note: "+18% vs October",
    meter: { value: 75, label: "Saved against last month", valueText: "18% more than October" },
  },
};

/** Nothing to measure yet (first use): no unit, no note and no meter. */
export const WithoutMeter: Story = {
  args: {
    value: "No budget yet",
    unit: undefined,
    caption: "Set a monthly limit in Guardrails",
    note: undefined,
    meter: undefined,
  },
};

/** The overview row of the dashboard: four cards sharing 1128px, 12px apart. */
export const OverviewRow: Story = {
  render: () => (
    <div className="grid w-282 grid-cols-4 gap-3">
      <StatCard
        tone="wasted"
        icon={Flame}
        value="$214.20"
        caption="Wasted right now · 3 idle GPUs"
        note="+$8.97/hr"
        meter={{ value: 30, label: "Idle GPUs", valueText: "3 of 12 GPUs idle" }}
      />
      <StatCard
        icon={Wallet}
        value="$8,240.00"
        unit="of $10,000"
        caption="Budget used · 82%"
        note="runs out Wed PM"
        meter={{ value: 80, label: "Budget used", valueText: "82% of budget used" }}
      />
      <StatCard
        icon={ShieldCheck}
        value="$1,240.00"
        caption="Saved this month · 14 actions"
        note="+18% vs October"
        meter={{ value: 75, label: "Saved against last month", valueText: "18% more than October" }}
      />
      <StatCard
        icon={Gauge}
        value="$31.20"
        unit="per hour"
        caption="Burn rate · 9 of 12 GPUs working"
        note="12 GPUs · 4 clusters"
        meter={{ value: 75, label: "GPUs working", valueText: "9 of 12 GPUs working" }}
      />
    </div>
  ),
};

/**
 * Large amounts and long text, as on the stress-test screen: the note is
 * cut off with a tooltip, the unit drops under the figure, the caption wraps.
 */
export const LongContent: Story = {
  args: {
    value: "$1,284,930",
    unit: "of $1,500,000",
    caption: "Budget used · 86% across 8 clusters in llm-research-production",
    note: "runs out Wednesday afternoon, around 4:30 PM",
    meter: { value: 86, label: "Budget used", valueText: "86% of budget used" },
  },
};
