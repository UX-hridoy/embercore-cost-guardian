import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Flame, Gauge, TrendingUp } from "lucide-react";

import { Badge } from "./badge";
import { Icon } from "./icon";

/**
 * Stories mirror the Figma Badge: every Variant, and the optional 12px icon
 * before the text. A plain badge has no hover or focus; those only exist
 * when the badge is a link (see AsLink: hover it or reach it with Tab).
 */
const meta = {
  title: "Kit/Badge",
  component: Badge,
  args: { children: "Needs you" },
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "secondary", "outline", "destructive"],
    },
  },
} satisfies Meta<typeof Badge>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Badge>Needs you</Badge>
      <Badge variant="secondary">Secondary</Badge>
      <Badge variant="outline">Forecast</Badge>
      <Badge variant="destructive">Failed</Badge>
    </div>
  ),
};

/** The icon repeats what the text says; it never replaces the text. */
export const WithIcon: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Badge variant="outline">
        <Icon icon={Gauge} />
        Idle
      </Badge>
      <Badge variant="outline">
        <Icon icon={TrendingUp} />
        Forecast
      </Badge>
      <Badge>
        <Icon icon={Flame} />
        Needs you
      </Badge>
    </div>
  ),
};

/** The badge's look on a link. Filled badges darken on hover. */
export const AsLink: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Badge asChild>
        <a href="#needs-you">Needs you</a>
      </Badge>
      <Badge asChild variant="outline">
        <a href="#forecast">Forecast</a>
      </Badge>
      <Badge asChild variant="destructive">
        <a href="#failed">Failed</a>
      </Badge>
    </div>
  ),
};
