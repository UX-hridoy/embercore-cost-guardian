import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { LogoMark } from "./logo-mark";

/**
 * The Embercore logo mark from the sidebar brand on screen 01.1. It is an
 * inline drawing in token colors, hidden from screen readers.
 */
const meta = {
  title: "Kit/Logo Mark",
  component: LogoMark,
} satisfies Meta<typeof LogoMark>;

export default meta;

type Story = StoryObj<typeof meta>;

/** At its designed 20px. */
export const Default: Story = {};

/** Sized with a class: the whole mark scales, stroke included. */
export const Large: Story = {
  args: { className: "size-16" },
};

/** As in the sidebar brand: the mark, 8px, then the word that names it. */
export const WithWordmark: Story = {
  render: () => (
    <div className="bg-sidebar flex h-12 w-60 items-center gap-2 px-3.5">
      <LogoMark />
      <span className="text-sidebar-foreground text-base font-semibold">Embercore</span>
    </div>
  ),
};
