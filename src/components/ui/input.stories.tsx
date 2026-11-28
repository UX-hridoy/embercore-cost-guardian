import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Input } from "./input";
import { Label } from "./label";

/**
 * Stories mirror the Figma Input states (Default, Filled, Error, Disabled)
 * with the text from our screens. Focus is a real browser state: click a
 * field or reach it with the Tab key.
 */
const meta = {
  title: "Kit/Input",
  component: Input,
  args: { "aria-label": "Monthly limit", placeholder: "Placeholder" },
  argTypes: {
    disabled: { control: "boolean" },
    "aria-invalid": { control: "boolean" },
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Input>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** Empty, showing its placeholder: the search field in "Protect a resource". */
export const Placeholder: Story = {
  args: { "aria-label": "Search clusters", placeholder: "Search clusters" },
};

/** Holding a value, with its label above: "Raise budget". */
export const Filled: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <Label htmlFor="input-story-limit">New monthly limit</Label>
      <Input id="input-story-limit" defaultValue="$14,000" />
    </div>
  ),
};

/** A line of help under the field, read by screen readers with the field. */
export const WithDescription: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <Label htmlFor="input-story-warn">Warn me</Label>
      <Input id="input-story-warn" defaultValue="80%" aria-describedby="input-story-warn-help" />
      <p id="input-story-warn-help" className="text-muted-foreground text-sm">
        Guardian sends an alert.
      </p>
    </div>
  ),
};

/**
 * The "Warn me" field on Guardrails with a value that is too high. The
 * outline turns red and the message says what is wrong; the message is
 * tied to the field, so a screen reader reads both together.
 */
export const Error: Story = {
  render: () => (
    <div className="flex w-45 flex-col gap-2">
      <Input
        aria-label="Warn me"
        defaultValue="120%"
        aria-invalid
        aria-describedby="input-story-error"
      />
      <p id="input-story-error" className="text-destructive text-sm">
        Must be below 95%.
      </p>
    </div>
  ),
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: "$10,000" },
};

/** The three fields on Guardrails are 180px wide. */
export const GuardrailsWidth: Story = {
  render: () => (
    <div className="w-45">
      <Input aria-label="Monthly limit" defaultValue="$10,000" />
    </div>
  ),
};
