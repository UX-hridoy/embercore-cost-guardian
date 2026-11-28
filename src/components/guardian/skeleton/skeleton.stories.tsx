import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Skeleton } from "./skeleton";

/**
 * Stories mirror the Figma Skeleton: every Shape. Each appears after 200ms
 * and then shimmers; switch on "reduce motion" in your system settings to
 * see it stay still.
 */
const meta = {
  title: "Guardian/Skeleton",
  component: Skeleton,
  args: { shape: "line" },
  argTypes: {
    shape: { control: "select", options: ["line", "block", "circle"] },
  },
} satisfies Meta<typeof Skeleton>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** One line of text. */
export const Line: Story = {};

/** A figure, a button or a chart. */
export const Block: Story = {
  args: { shape: "block" },
};

/** An avatar or an icon tile. */
export const Circle: Story = {
  args: { shape: "circle" },
};

/**
 * A stat card while it loads, with the sizes from "01.3 · Dashboard ·
 * Loading": each shape takes the size of what replaces it. The region that
 * is loading carries `aria-busy`; the shapes themselves are hidden from
 * screen readers.
 */
export const StatCardLoading: Story = {
  render: () => (
    <div
      role="group"
      aria-label="Wasted right now"
      aria-busy="true"
      className="border-border bg-card flex w-68.25 flex-col gap-3.5 rounded-xl border p-4"
    >
      <Skeleton shape="circle" />
      <Skeleton shape="block" className="h-6 w-32" />
      <Skeleton shape="line" className="w-42.5" />
      <Skeleton shape="line" className="h-3.5 w-full" />
    </div>
  ),
};
