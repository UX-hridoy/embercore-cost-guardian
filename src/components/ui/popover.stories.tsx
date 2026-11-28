import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Bell } from "lucide-react";

import { Button } from "./button";
import { Icon } from "./icon";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

/**
 * Stories show the popover shell two ways: plain, with the kit's padding,
 * and as the sectioned Notifications panel from Figma board 06.1. Each one
 * starts open; press Escape to close it and the button to open it again.
 */
const meta = {
  title: "Kit/Popover",
  component: Popover,
  args: { defaultOpen: true },
  decorators: [
    (Story) => (
      <div className="h-64 w-100">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Popover>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The plain shell: 320px wide with 16px of padding. */
export const Default: Story = {
  render: (args) => (
    <Popover {...args}>
      <PopoverTrigger asChild>
        <Button variant="outline">Why this estimate?</Button>
      </PopoverTrigger>
      <PopoverContent aria-labelledby="popover-story-title">
        <div className="flex flex-col gap-1">
          <p id="popover-story-title" className="text-sm font-medium">
            How the saving is estimated
          </p>
          <p className="text-caption text-muted-foreground">
            The on-demand price of 3 H100s for every hour they would have stayed idle.
          </p>
        </div>
      </PopoverContent>
    </Popover>
  ),
};

/**
 * The Notifications panel shell: 400px wide, no padding of its own, with a
 * header, a list area and a footer split off by a `border-subtle` line.
 */
export const Notifications: Story = {
  render: (args) => (
    <Popover {...args}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Notifications">
          <Icon icon={Bell} />
        </Button>
      </PopoverTrigger>
      <PopoverContent aria-labelledby="popover-story-notifications" className="w-100 p-0">
        <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-3">
          <p id="popover-story-notifications" className="text-sm font-medium">
            Notifications
          </p>
          <span className="text-caption text-muted-foreground">2 new</span>
        </div>
        <ul className="text-caption flex flex-col gap-3 px-4 pb-4">
          <li>Guardian stopped 3 H100s on training-cluster-2.</li>
          <li>The monthly limit is 59% used.</li>
        </ul>
        <div className="border-border-subtle flex justify-center border-t p-2">
          <Button variant="ghost" size="sm">
            View all activity
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  ),
};

/** Closed: click the button, or reach it with the Tab key and press Enter. */
export const Closed: Story = {
  args: { defaultOpen: false },
  render: Default.render,
};
