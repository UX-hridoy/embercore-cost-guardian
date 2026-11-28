import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { TickMeter } from "./tick-meter";

/**
 * Stories mirror the Figma Tick Meter: every Tone, and Fill from 0 to 100.
 * Figma has steps of 5 only because each value needs a variant; here
 * `value` is any number.
 */
const meta = {
  title: "Guardian/Tick Meter",
  component: TickMeter,
  args: { value: 82, tone: "brand", label: "Budget used", valueText: "82% of budget used" },
  argTypes: {
    value: { control: { type: "range", min: 0, max: 100, step: 1 } },
    tone: { control: "select", options: ["brand", "wasted", "warning"] },
  },
} satisfies Meta<typeof TickMeter>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** Indigo: an ordinary share. Here, the budget: $8,240.00 of $10,000 spent. */
export const Brand: Story = {};

/** Ember: only for a share that is wasted money. */
export const Wasted: Story = {
  args: { value: 30, tone: "wasted", label: "Idle GPUs", valueText: "3 idle GPUs" },
};

/** Amber: a share past a caution line. */
export const Warning: Story = {
  args: { value: 95, tone: "warning", label: "Budget used", valueText: "95% of budget used" },
};

/** Nothing filled: only the track shows. */
export const Empty: Story = {
  args: { value: 0, valueText: "0% of budget used" },
};

/** Completely filled: no track shows. */
export const Full: Story = {
  args: { value: 100, valueText: "100% of budget used" },
};

/** Every Figma step, 0 to 100 in fives, in each tone. */
export const Steps: Story = {
  render: () => (
    <div className="grid grid-cols-3 gap-x-6 gap-y-2">
      {Array.from({ length: 21 }, (_, index) => index * 5).map((value) =>
        (["brand", "wasted", "warning"] as const).map((tone) => (
          <TickMeter
            key={`${tone}-${value}`}
            value={value}
            tone={tone}
            label={`${tone} ${value}`}
          />
        )),
      )}
    </div>
  ),
};

/**
 * The sizes used on the screens: 239 × 18 in a stat card, 120 × 14 in the
 * cluster list, 72 × 16 in the review panel's budget table. The ticks keep
 * their width; only how many fit changes.
 */
export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <TickMeter
        value={30}
        tone="wasted"
        label="Wasted right now"
        valueText="3 idle GPUs"
        className="w-59.75"
      />
      <TickMeter value={75} label="GPUs busy" className="h-3.5" />
      <TickMeter value={82} label="Budget used" className="h-4 w-18" />
    </div>
  ),
};
