import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Separator } from "./separator";

/** Stories mirror the Figma Separator: Horizontal and Vertical. */
const meta = {
  title: "Kit/Separator",
  component: Separator,
  argTypes: {
    orientation: { control: "select", options: ["horizontal", "vertical"] },
    decorative: { control: "boolean" },
  },
} satisfies Meta<typeof Separator>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {
  render: (args) => (
    <div className="flex h-20 w-80 items-center justify-center">
      <Separator {...args} />
    </div>
  ),
};

export const Horizontal: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-3">
      <p className="text-sm">Idle for 6 days</p>
      <Separator />
      <p className="text-muted-foreground text-sm">No jobs, no logins, no network traffic.</p>
    </div>
  ),
};

/** A vertical line fills the height of its row, so the row sets the height. */
export const Vertical: Story = {
  render: () => (
    <div className="flex h-5 items-center gap-3 text-sm">
      <span>us-east-1</span>
      <Separator orientation="vertical" />
      <span>A100 × 4</span>
      <Separator orientation="vertical" />
      <span>llm-research</span>
    </div>
  ),
};
