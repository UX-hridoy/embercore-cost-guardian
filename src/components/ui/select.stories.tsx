import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Label } from "./label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";

/**
 * Stories mirror the Figma Select states (Default, Filled, Disabled) with
 * the three selects on Guardrails. Click a trigger, or reach it with the
 * Tab key and press Enter, to open its list.
 */
const meta = {
  title: "Kit/Select",
  component: Select,
} satisfies Meta<typeof Select>;

export default meta;

type Story = StoryObj<typeof meta>;

const idleOptions = [
  { value: "30m", label: "30 minutes" },
  { value: "1h", label: "1 hour" },
  { value: "2h", label: "2 hours" },
  { value: "4h", label: "4 hours" },
  { value: "8h", label: "8 hours" },
] as const;

function IdleOptions() {
  return (
    <SelectContent>
      {idleOptions.map((option) => (
        <SelectItem key={option.value} value={option.value}>
          {option.label}
        </SelectItem>
      ))}
    </SelectContent>
  );
}

/** "Idle for at least" on Guardrails: 180px wide, holding a value. */
export const Filled: Story = {
  render: () => (
    <Select defaultValue="2h">
      <SelectTrigger aria-label="Idle for at least" className="w-45">
        <SelectValue />
      </SelectTrigger>
      <IdleOptions />
    </Select>
  ),
};

/** Nothing chosen yet: the placeholder is in the muted text color. */
export const Placeholder: Story = {
  render: () => (
    <Select>
      <SelectTrigger aria-label="Idle for at least" className="w-45">
        <SelectValue placeholder="Choose a time" />
      </SelectTrigger>
      <IdleOptions />
    </Select>
  ),
};

/** With a visible label above, tied to the trigger by `htmlFor`. */
export const WithLabel: Story = {
  render: () => (
    <div className="flex w-50 flex-col gap-2">
      <Label htmlFor="select-story-mute">After “actually busy”</Label>
      <Select defaultValue="7d">
        <SelectTrigger id="select-story-mute" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="1d">Mute 1 day</SelectItem>
          <SelectItem value="7d">Mute 7 days</SelectItem>
          <SelectItem value="30d">Mute 30 days</SelectItem>
        </SelectContent>
      </Select>
    </div>
  ),
};

/** Held open, so the list can be seen without a pointer. The chosen option has a tick. */
export const Open: Story = {
  render: () => (
    <div className="h-56">
      <Select defaultValue="2h" defaultOpen>
        <SelectTrigger aria-label="Idle for at least" className="w-45">
          <SelectValue />
        </SelectTrigger>
        <IdleOptions />
      </Select>
    </div>
  ),
};

/** One option that cannot be chosen; the arrow keys skip it. */
export const DisabledOption: Story = {
  render: () => (
    <Select defaultValue="10m">
      <SelectTrigger aria-label="Ignore data older than" className="w-45">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="5m">5 minutes</SelectItem>
        <SelectItem value="10m">10 minutes</SelectItem>
        <SelectItem value="30m" disabled>
          30 minutes
        </SelectItem>
      </SelectContent>
    </Select>
  ),
};

export const Disabled: Story = {
  render: () => (
    <Select defaultValue="2h" disabled>
      <SelectTrigger aria-label="Idle for at least" className="w-45">
        <SelectValue />
      </SelectTrigger>
      <IdleOptions />
    </Select>
  ),
};
