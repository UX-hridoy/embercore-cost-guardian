import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Input } from "./input";
import { Label } from "./label";

/**
 * The visible name of a form control. On its own it is only text; the
 * WithInput story shows it doing its job.
 */
const meta = {
  title: "Kit/Label",
  component: Label,
  args: { children: "New monthly limit" },
} satisfies Meta<typeof Label>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Click the label: the field takes focus, because `htmlFor` points at it. */
export const WithInput: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-2">
      <Label htmlFor="label-story-limit">New monthly limit</Label>
      <Input id="label-story-limit" defaultValue="$14,000" />
    </div>
  ),
};
