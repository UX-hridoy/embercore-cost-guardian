import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { RadioGroup, RadioGroupItem } from "./radio-group";

/**
 * Stories mirror the Figma "Radio / Item" as it is used in the "Dismiss
 * with a reason" dialog. Reach the group with the Tab key, then use the
 * arrow keys to move between options.
 */
const meta = {
  title: "Kit/Radio Group",
  component: RadioGroup,
  args: { "aria-label": "Reason for dismissing", defaultValue: "busy" },
  argTypes: {
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof RadioGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The three reasons in the dialog, each with a line saying what it does. */
export const DismissWithAReason: Story = {
  render: (args) => (
    <RadioGroup {...args} className="w-102.5">
      <RadioGroupItem
        value="busy"
        label="It is actually busy"
        description="Mutes idle findings here for 7 days."
      />
      <RadioGroupItem
        value="protect"
        label="Protect it"
        description="Guardian never flags or touches it again."
      />
      <RadioGroupItem
        value="later"
        label="Not now"
        description="Hides this finding. It can come back."
      />
    </RadioGroup>
  ),
};

/** Nothing chosen yet. */
export const NoneChosen: Story = {
  args: { defaultValue: undefined },
  render: DismissWithAReason.render,
};

export const TitlesOnly: Story = {
  render: (args) => (
    <RadioGroup {...args}>
      <RadioGroupItem value="busy" label="It is actually busy" />
      <RadioGroupItem value="protect" label="Protect it" />
      <RadioGroupItem value="later" label="Not now" />
    </RadioGroup>
  ),
};

/** One option that cannot be chosen; the arrow keys skip it. */
export const DisabledOption: Story = {
  render: (args) => (
    <RadioGroup {...args}>
      <RadioGroupItem
        value="busy"
        label="It is actually busy"
        description="Mutes idle findings here for 7 days."
      />
      <RadioGroupItem
        value="protect"
        label="Protect it"
        description="Only an admin can protect a resource."
        disabled
      />
      <RadioGroupItem
        value="later"
        label="Not now"
        description="Hides this finding. It can come back."
      />
    </RadioGroup>
  ),
};

export const Disabled: Story = {
  args: { disabled: true },
  render: DismissWithAReason.render,
};
