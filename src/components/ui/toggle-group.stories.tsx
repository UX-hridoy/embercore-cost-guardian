import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import { ToggleGroup, ToggleGroupItem } from "./toggle-group";

/**
 * The two ways the product uses a group of toggles: the time range and the
 * three-way autonomy choice. Both are "pick exactly one", so each story
 * ignores the empty value a second click on the chosen option would send.
 *
 * Keyboard: reach the group with the Tab key, then use the arrow keys.
 */
const meta = {
  title: "Kit/Toggle Group",
  component: ToggleGroup,
} satisfies Meta<typeof ToggleGroup>;

export default meta;

type Story = StoryObj<typeof ToggleGroup>;

function TimeRangeExample() {
  const [range, setRange] = useState("month");

  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      aria-label="Time range"
      value={range}
      onValueChange={(next) => {
        if (next) setRange(next);
      }}
    >
      <ToggleGroupItem value="24h">24 hours</ToggleGroupItem>
      <ToggleGroupItem value="7d">7 days</ToggleGroupItem>
      <ToggleGroupItem value="month">This month</ToggleGroupItem>
    </ToggleGroup>
  );
}

/** The time range above the charts. Exactly one option is on. */
export const TimeRange: Story = {
  render: () => <TimeRangeExample />,
};

function AutonomyExample({ suggestOnly = false }: { suggestOnly?: boolean }) {
  const [mode, setMode] = useState(suggestOnly ? "suggest" : "ask");

  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      aria-label={suggestOnly ? "Autonomy for Delete idle storage" : "Autonomy for Stop idle GPUs"}
      value={mode}
      onValueChange={(next) => {
        if (next) setMode(next);
      }}
    >
      <ToggleGroupItem value="suggest">Suggest</ToggleGroupItem>
      <ToggleGroupItem value="ask" disabled={suggestOnly}>
        Ask first
      </ToggleGroupItem>
      <ToggleGroupItem value="auto" disabled={suggestOnly}>
        Automatic
      </ToggleGroupItem>
    </ToggleGroup>
  );
}

/** How much the agent may do on its own, on the Guardrails screen. */
export const AutonomyChoice: Story = {
  render: () => <AutonomyExample />,
};

/**
 * "Delete idle storage" can only be suggested: the other two options are
 * disabled and unselected, and the arrow keys skip them.
 */
export const AutonomySuggestOnly: Story = {
  render: () => <AutonomyExample suggestOnly />,
};

/** `disabled` on the group switches every option off. */
export const DisabledGroup: Story = {
  render: () => (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      aria-label="Time range"
      defaultValue="7d"
      disabled
    >
      <ToggleGroupItem value="24h">24 hours</ToggleGroupItem>
      <ToggleGroupItem value="7d">7 days</ToggleGroupItem>
      <ToggleGroupItem value="month">This month</ToggleGroupItem>
    </ToggleGroup>
  ),
};

/** `type="multiple"`: any number of options can be on, in the plain variant. */
export const Multiple: Story = {
  render: () => (
    <ToggleGroup type="multiple" aria-label="Show on chart" defaultValue={["spend"]}>
      <ToggleGroupItem value="spend">Spend</ToggleGroupItem>
      <ToggleGroupItem value="waste">Waste</ToggleGroupItem>
      <ToggleGroupItem value="forecast">Forecast</ToggleGroupItem>
    </ToggleGroup>
  ),
};
