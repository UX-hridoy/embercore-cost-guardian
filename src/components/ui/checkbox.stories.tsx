import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Checkbox } from "./checkbox";

/**
 * Stories mirror the Figma Checkbox: unticked, ticked and disabled, with a
 * label and a description. Focus is a real browser state: reach a box with
 * the Tab key.
 */
const meta = {
  title: "Kit/Checkbox",
  component: Checkbox,
  args: { label: "eval-runner", description: "1 × A100 · steady" },
  argTypes: {
    label: { control: "text" },
    description: { control: "text" },
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof Checkbox>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Click the box or its label, or focus the box and press Space. */
export const Playground: Story = {};

export const Unchecked: Story = {};

export const Checked: Story = {
  args: { defaultChecked: true },
};

/** The box fades to half and the label to 70%; the description stays, to say why. */
export const CheckedAndDisabled: Story = {
  args: {
    label: "prod-inference",
    description: "Already protected",
    defaultChecked: true,
    disabled: true,
  },
};

export const UncheckedAndDisabled: Story = {
  args: { disabled: true },
};

export const LabelOnly: Story = {
  args: { description: undefined },
};

/** With no visible label, the box takes its name from `aria-label`. */
export const BoxOnly: Story = {
  args: { label: undefined, description: undefined, "aria-label": "Select eval-runner" },
};

/** The list in the "Protect a resource" dialog: rows 16px apart. */
export const ProtectAResource: Story = {
  render: () => (
    <div className="flex w-102.5 flex-col gap-4">
      <Checkbox label="eval-runner" description="1 × A100 · steady" defaultChecked />
      <Checkbox label="finetune-llama-70b" description="4 × H200 · training" />
      <Checkbox label="training-cluster-2" description="3 × H100 · idle 24 h" />
      <Checkbox label="prod-inference" description="Already protected" defaultChecked disabled />
    </div>
  ),
};
