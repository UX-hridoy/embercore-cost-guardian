import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Button } from "./button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

/**
 * Stories mirror the Figma Tooltip: one look, four sides. A tooltip opens
 * on hover and on keyboard focus; the Sides and CutOffText stories hold it
 * open so it can be seen without a pointer.
 */
const meta = {
  title: "Kit/Tooltip",
  component: TooltipContent,
  args: { children: "This is a tooltip", side: "top" },
  argTypes: {
    side: { control: "select", options: ["top", "bottom", "left", "right"] },
    children: { control: "text" },
  },
  decorators: [
    (Story) => (
      <TooltipProvider>
        <div className="p-16">
          <Story />
        </div>
      </TooltipProvider>
    ),
  ],
} satisfies Meta<typeof TooltipContent>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Hover the button, or reach it with the Tab key. */
export const Playground: Story = {
  render: (args) => (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="outline">Hover or focus me</Button>
      </TooltipTrigger>
      <TooltipContent {...args} />
    </Tooltip>
  ),
};

const sides = ["top", "bottom", "left", "right"] as const;

export const Sides: Story = {
  render: () => (
    <div className="grid grid-cols-2 gap-x-64 gap-y-20">
      {sides.map((side) => (
        <Tooltip key={side} open>
          <TooltipTrigger asChild>
            <Button variant="outline">{side[0]?.toUpperCase() + side.slice(1)}</Button>
          </TooltipTrigger>
          <TooltipContent side={side}>This is a tooltip</TooltipContent>
        </Tooltip>
      ))}
    </div>
  ),
};

/**
 * What the tooltip is for: the full text of something cut off. The cut-off
 * text can be reached with the Tab key, so the tooltip is not pointer-only.
 */
export const CutOffText: Story = {
  render: () => (
    <Tooltip open>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="block w-40 truncate text-sm">
          Low GPU use, but the network is busy
        </span>
      </TooltipTrigger>
      <TooltipContent side="bottom">Low GPU use, but the network is busy</TooltipContent>
    </Tooltip>
  ),
};
