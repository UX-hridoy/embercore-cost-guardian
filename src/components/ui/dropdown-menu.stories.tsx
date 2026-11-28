import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Ellipsis, Server, ShieldCheck, TriangleAlert, X } from "lucide-react";

import { Button } from "./button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { Icon } from "./icon";

/**
 * Stories mirror the three menus on Figma board 06.1. Each one starts open
 * so it can be seen without a pointer; press Escape to close it, then
 * Enter or the down arrow on the button to open it again.
 */
const meta = {
  title: "Kit/Dropdown Menu",
  component: DropdownMenu,
  args: { defaultOpen: true },
  decorators: [
    (Story) => (
      <div className="h-64 w-60">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DropdownMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The "More" menu: items with icons, a separator and a destructive item. */
export const MoreMenu: Story = {
  render: (args) => (
    <DropdownMenu {...args}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost">More</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-60">
        <DropdownMenuItem>
          <Icon icon={X} />
          Dismiss…
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Icon icon={ShieldCheck} />
          Mark as protected
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Icon icon={Server} />
          View cluster
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">
          <Icon icon={TriangleAlert} />
          Stop without snapshot…
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};

/** The Snooze menu: a labelled group, with the time each option ends on the right. */
export const SnoozeMenu: Story = {
  render: (args) => (
    <DropdownMenu {...args}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">Snooze</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuGroup label="Hide until">
          <DropdownMenuItem>
            In 1 hour
            <DropdownMenuShortcut>09:04</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem>
            Tomorrow morning
            <DropdownMenuShortcut>Tue 08:00</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem>
            In 1 week
            <DropdownMenuShortcut>Mon 1 Dec</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem>Pick a time…</DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};

/** A table row's menu, opened from an icon button that is named for screen readers. */
export const TableRowMenu: Story = {
  render: (args) => (
    <DropdownMenu {...args}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Row actions">
          <Icon icon={Ellipsis} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuItem>View details</DropdownMenuItem>
        <DropdownMenuItem>View in activity</DropdownMenuItem>
        <DropdownMenuItem>Copy link</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          Undo
          <DropdownMenuShortcut>4:12 left</DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};

/** An item that cannot be chosen: half opacity, and the arrow keys skip it. */
export const DisabledItem: Story = {
  render: (args) => (
    <DropdownMenu {...args}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Row actions">
          <Icon icon={Ellipsis} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuItem>View details</DropdownMenuItem>
        <DropdownMenuItem>View in activity</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled>
          Undo
          <DropdownMenuShortcut>Expired</DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};

/** Closed: click the button, or reach it with the Tab key and press Enter. */
export const Closed: Story = {
  args: { defaultOpen: false },
  render: MoreMenu.render,
};
