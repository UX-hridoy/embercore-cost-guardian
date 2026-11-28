import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Label } from "./label";
import { Switch } from "./switch";

/**
 * Stories mirror the Figma Switch: off and on. Off is how both switches on
 * Guardrails start. Focus is a real browser state: reach the switch with
 * the Tab key.
 */
const meta = {
  title: "Kit/Switch",
  component: Switch,
  args: { "aria-label": "Pause Guardian" },
  argTypes: {
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof Switch>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Click the switch, or focus it and press Space. */
export const Playground: Story = {};

export const Off: Story = {};

export const On: Story = {
  args: { defaultChecked: true },
};

export const Disabled: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Switch aria-label="Hard stop at 100%, off" disabled />
      <Switch aria-label="Hard stop at 100%, on" disabled defaultChecked />
    </div>
  ),
};

/**
 * As on Guardrails: the name and the description sit to the left and are
 * tied to the switch, so a screen reader reads "Hard stop at 100%, switch,
 * off, Stops unprotected jobs without asking."
 */
export const WithLabelAndDescription: Story = {
  render: () => (
    <div className="flex w-130 items-center justify-between gap-6">
      <div className="flex flex-col gap-0.5">
        <Label htmlFor="switch-story-hard-stop" className="leading-5">
          Hard stop at 100%
        </Label>
        <p id="switch-story-hard-stop-help" className="text-caption text-muted-foreground">
          Stops unprotected jobs without asking.
        </p>
      </div>
      <Switch id="switch-story-hard-stop" aria-describedby="switch-story-hard-stop-help" />
    </div>
  ),
};
