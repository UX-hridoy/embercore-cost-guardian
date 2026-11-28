import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { GpuBars } from "./gpu-bars";

/**
 * Stories mirror the Figma GPU Bars: State (Busy, Idle) × Count (1 to 4).
 * The heights are the Figma samples turned into percentages; in the product
 * each one is that GPU's utilization.
 */
const meta = {
  title: "Guardian/GPU Bars",
  component: GpuBars,
  args: { state: "busy", utilization: [92, 88, 96, 83], label: "4 of 4 GPUs busy" },
  argTypes: {
    state: { control: "inline-radio", options: ["busy", "idle"] },
  },
} satisfies Meta<typeof GpuBars>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The Figma sample heights: 22, 21, 23 and 20px of 24 when busy; 3, 3, 4 and 3px when idle. */
const busySample = [22, 21, 23, 20].map((height) => (height / 24) * 100);
const idleSample = [3, 3, 4, 3].map((height) => (height / 24) * 100);

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** Indigo: a working cluster, 4 × H200 in finetune-llama-70b. */
export const Busy: Story = {
  args: { utilization: busySample },
};

/** Ember: the idle cluster of the main scenario, 3 × H100 in training-cluster-2. */
export const Idle: Story = {
  args: { state: "idle", utilization: idleSample.slice(0, 3), label: "3 of 3 GPUs idle" },
};

/** Every Figma variant: one to four bars in each state. */
export const Counts: Story = {
  render: () => (
    <div className="grid grid-cols-4 justify-items-start gap-6">
      {[1, 2, 3, 4].map((count) => (
        <GpuBars
          key={`busy-${count}`}
          state="busy"
          utilization={busySample.slice(0, count)}
          label={`${count} of ${count} GPUs busy`}
        />
      ))}
      {[1, 2, 3, 4].map((count) => (
        <GpuBars
          key={`idle-${count}`}
          state="idle"
          utilization={idleSample.slice(0, count)}
          label={`${count} of ${count} GPUs idle`}
        />
      ))}
    </div>
  ),
};

/** A cluster of 8 GPUs still draws four bars; the text beside it carries the count. */
export const MoreThanFour: Story = {
  args: { utilization: [92, 88, 96, 83, 90, 91, 87, 95], label: "8 of 8 GPUs busy" },
};

/** The ends of the scale: 0% keeps a 3px mark, 100% fills the track, and stray values are brought inside. */
export const Edges: Story = {
  args: { utilization: [0, 100, -20, 140], label: "GPU use at the ends of the scale" },
};
