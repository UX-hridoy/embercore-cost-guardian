import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import { Card } from "@/components/guardian/card/card";

import { SettingRow, type SettingOption, type SettingRowProps } from "./setting-row";

/**
 * Stories mirror the Figma Setting Row (Control: Switch, Select, Input,
 * Choice, Button, None) with the text of the Guardrails page (04.1) and
 * its error state (04.2), in a card that leaves the row the 519px it has
 * in the Budget card. The row holds no state, so each example keeps its
 * own value the way a screen would.
 */
const meta = {
  title: "Guardian/Setting Row",
  component: SettingRow,
  decorators: [
    (Story) => (
      <Card className="w-142.25 px-6">
        <Story />
      </Card>
    ),
  ],
} satisfies Meta<SettingRowProps>;

export default meta;

type Story = StoryObj<SettingRowProps>;

const autonomyOptions: SettingOption[] = [
  { value: "suggest", label: "Suggest" },
  { value: "ask-first", label: "Ask first" },
  { value: "automatic", label: "Automatic" },
];

const idleOptions: SettingOption[] = [
  { value: "1h", label: "1 hour" },
  { value: "2h", label: "2 hours" },
  { value: "4h", label: "4 hours" },
  { value: "8h", label: "8 hours" },
];

function SwitchExample({ disabled = false }: { disabled?: boolean }) {
  const [checked, setChecked] = useState(false);
  return (
    <SettingRow
      control="switch"
      title="Hard stop at 100%"
      description="Stops unprotected jobs without asking."
      checked={checked}
      onCheckedChange={setChecked}
      disabled={disabled}
    />
  );
}

function SelectExample() {
  const [value, setValue] = useState("2h");
  return (
    <SettingRow
      control="select"
      title="Idle for at least"
      description="All five signals must agree."
      value={value}
      onValueChange={setValue}
      options={idleOptions}
    />
  );
}

function InputExample({
  title = "Warn me",
  description = "Guardian sends an alert.",
  initial,
  error,
}: {
  title?: string;
  description?: string;
  initial: string;
  error?: string;
}) {
  const [value, setValue] = useState(initial);
  return (
    <SettingRow
      control="input"
      title={title}
      description={description}
      value={value}
      onValueChange={setValue}
      error={error}
      inputProps={{ inputMode: "numeric" }}
    />
  );
}

function ChoiceExample({
  title,
  description,
  initial,
  options = autonomyOptions,
}: {
  title: string;
  description: string;
  initial: string;
  options?: SettingOption[];
}) {
  const [value, setValue] = useState(initial);
  return (
    <SettingRow
      control="choice"
      title={title}
      description={description}
      value={value}
      onValueChange={setValue}
      options={options}
    />
  );
}

/** An on/off switch. Click the title or the switch. */
export const Switch: Story = {
  render: () => <SwitchExample />,
};

/** A switch that cannot be changed. */
export const SwitchDisabled: Story = {
  render: () => <SwitchExample disabled />,
};

/** A select, 180px wide. */
export const Select: Story = {
  render: () => <SelectExample />,
};

/** A text field, 180px wide. */
export const Input: Story = {
  render: () => <InputExample initial="80%" />,
};

/**
 * Screen 04.2: the field is outlined in red and the message under it says
 * what is wrong. The row grows from 73 to 97px. A screen reader reads the
 * help line and the message with the field.
 */
export const InputWithError: Story = {
  render: () => <InputExample initial="120%" error="Must be below 95%." />,
};

/** The three-way autonomy choice. One option is always chosen. */
export const Choice: Story = {
  render: () => (
    <ChoiceExample
      title="Stop idle GPUs"
      description="Snapshot first. Undo for 10 minutes."
      initial="ask-first"
    />
  ),
};

/**
 * "Delete idle storage" on the Guardrails page: it can only be suggested,
 * so the other two options are disabled and the description says why.
 */
export const ChoiceWithDisabledOptions: Story = {
  render: () => (
    <ChoiceExample
      title="Delete idle storage"
      description="Can’t be undone, so suggest only."
      initial="suggest"
      options={[
        { value: "suggest", label: "Suggest" },
        { value: "ask-first", label: "Ask first", disabled: true },
        { value: "automatic", label: "Automatic", disabled: true },
      ]}
    />
  ),
};

/** One quiet button that acts on the row. Screen readers hear "Remove prod-inference". */
export const Button: Story = {
  render: () => (
    <SettingRow
      control="button"
      title="prod-inference"
      description="4 × L40S · serving endpoint · protected by Sam"
      actionLabel="Remove"
      onAction={() => {}}
    />
  ),
};

/** No control: a title and a description only. */
export const None: Story = {
  render: () => <SettingRow title="Warn me" description="Guardian sends an alert." />,
};

/** Without a description the row is 53px tall. */
export const WithoutDescription: Story = {
  render: () => (
    <SettingRow control="switch" title="Pause Guardian" checked onCheckedChange={() => {}} />
  ),
};

/** The Budget rules of screen 04.2: four rows, one with an error. The last row has no line. */
export const BudgetRules: Story = {
  render: () => (
    <>
      <InputExample
        title="Monthly limit"
        description="Applies to everything in this project."
        initial="$14,000"
      />
      <InputExample initial="120%" error="Must be below 95%." />
      <InputExample
        title="Propose a pause"
        description="Guardian asks before it stops a job."
        initial="95%"
      />
      <SwitchExample />
    </>
  ),
};

/** A long title and description wrap; the control keeps its size. */
export const LongContent: Story = {
  render: () => (
    <ChoiceExample
      title="Pause a job when the project reaches its monthly budget limit"
      description="Resumes from its last checkpoint. Jobs without a checkpoint are never paused automatically, whatever is chosen here."
      initial="ask-first"
    />
  ),
};
