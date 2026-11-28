import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Bold } from "lucide-react";

import { Icon } from "./icon";
import { Toggle } from "./toggle";

/**
 * Stories mirror the Figma Toggle: every Variant and Size, and the states
 * that can be shown without a pointer (on and disabled). Hover and focus
 * are real browser states; hover a toggle or reach it with the Tab key.
 */
const meta = {
  title: "Kit/Toggle",
  component: Toggle,
  args: { children: "Text" },
  argTypes: {
    variant: { control: "select", options: ["default", "outline"] },
    size: { control: "select", options: ["default", "sm"] },
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof Toggle>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. Click the toggle to switch it. */
export const Playground: Story = {};

const variants = ["default", "outline"] as const;
const sizes = ["default", "sm"] as const;

export const Variants: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      {variants.map((variant) => (
        <Toggle key={variant} variant={variant}>
          <Icon icon={Bold} />
          {variant === "default" ? "Default" : "Outline"}
        </Toggle>
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      {variants.map((variant) => (
        <div key={variant} className="flex items-center gap-3">
          {sizes.map((size) => (
            <Toggle key={size} variant={variant} size={size}>
              <Icon icon={Bold} />
              {size === "default" ? "Default" : "Small"}
            </Toggle>
          ))}
        </div>
      ))}
    </div>
  ),
};

/** Figma calls this state "Pressed". */
export const On: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      {variants.map((variant) => (
        <Toggle key={variant} variant={variant} defaultPressed>
          <Icon icon={Bold} />
          Text
        </Toggle>
      ))}
    </div>
  ),
};

export const Disabled: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      {variants.map((variant) => (
        <Toggle key={variant} variant={variant} disabled>
          <Icon icon={Bold} />
          Text
        </Toggle>
      ))}
    </div>
  ),
};

/** With no text, the toggle takes its name from `aria-label`. */
export const IconOnly: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      {variants.map((variant) => (
        <Toggle key={variant} variant={variant} aria-label="Bold">
          <Icon icon={Bold} />
        </Toggle>
      ))}
    </div>
  ),
};
