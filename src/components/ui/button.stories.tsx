import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ChevronDown, Plus, SlidersHorizontal } from "lucide-react";

import { Button } from "./button";
import { Icon } from "./icon";

/**
 * Stories mirror the Figma Button: every Variant, every Size, and the
 * states that can be shown without a pointer (disabled and loading).
 * Hover and focus are real browser states; hover a button or reach it with
 * the Tab key to see them.
 */
const meta = {
  title: "Kit/Button",
  component: Button,
  args: { children: "Review & fix" },
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "secondary", "outline", "ghost", "link", "destructive"],
    },
    size: { control: "select", options: ["default", "sm", "lg", "icon"] },
    loading: { control: "boolean" },
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

const variants = ["default", "secondary", "outline", "ghost", "link", "destructive"] as const;

export const Variants: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      {variants.map((variant) => (
        <Button key={variant} variant={variant}>
          {variant === "default" ? "Review & fix" : variant[0]?.toUpperCase() + variant.slice(1)}
        </Button>
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Button size="sm">Small</Button>
      <Button size="default">Default</Button>
      <Button size="lg">Large</Button>
      <Button size="icon" variant="secondary" aria-label="Open guardrails">
        <Icon icon={SlidersHorizontal} />
      </Button>
    </div>
  ),
};

export const WithIcons: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Button variant="outline" size="sm">
        <Icon icon={Plus} />
        Add guardrail
      </Button>
      <Button variant="outline">
        Project: llm-research
        <Icon icon={ChevronDown} />
      </Button>
    </div>
  ),
};

export const Disabled: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      {variants.map((variant) => (
        <Button key={variant} variant={variant} disabled>
          {variant[0]?.toUpperCase() + variant.slice(1)}
        </Button>
      ))}
    </div>
  ),
};

/** The label says what is happening. The button cannot be pressed again. */
export const Loading: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Button loading>Stopping</Button>
      <Button variant="outline" loading>
        Restarting
      </Button>
      <Button variant="destructive" loading>
        Stopping
      </Button>
    </div>
  ),
};

/** The button's look on a link, for navigation that should read as a button. */
export const AsLink: Story = {
  render: () => (
    <Button asChild variant="outline">
      <a href="#activity">View activity</a>
    </Button>
  ),
};
