import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Card } from "./card";

/**
 * Card is the surface recipe from the screens, not a Figma component:
 * fill, glow, outline, 16px corners and the card shadow. The samples use
 * the sizes of real cards so the glow can be compared with Figma.
 */
const meta = {
  title: "Guardian/Card",
  component: Card,
  args: { surface: "card" },
  argTypes: {
    surface: { control: "inline-radio", options: ["card", "sunken"] },
  },
  render: (args) => (
    <Card {...args} className="h-60 w-139 p-6">
      <p className="text-title-md text-foreground">Idle Watchdog</p>
      <p className="text-caption text-muted-foreground mt-1">
        A card is only the surface. Its content brings its own padding and layout.
      </p>
    </Card>
  ),
} satisfies Meta<typeof Card>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Change any prop in the Controls panel below. */
export const Playground: Story = {};

/** The raised card of every page, at a zone card's 556px width: `card` fill, indigo glow at the top, `border` outline. */
export const Default: Story = {};

/** The darker surface under a Stat Card, at its 273 × 168px: `surface-sunken`, a fainter glow, `border-subtle`. */
export const Sunken: Story = {
  args: { surface: "sunken" },
  render: (args) => <Card {...args} className="h-42 w-68.25" />,
};

/** The Scorecard on the Activity page: a card with its own padding (24px, 12px at the bottom). */
export const WithPadding: Story = {
  render: (args) => (
    <Card {...args} className="w-88 px-6 pt-6 pb-3">
      <p className="text-title-md text-foreground">This month</p>
      <p className="text-caption text-muted-foreground mt-1">Padding is added with a class.</p>
    </Card>
  ),
};

/** As a named region of the page: the look sits on a `<section>` through `asChild`. */
export const AsSection: Story = {
  render: (args) => (
    <Card {...args} asChild className="w-139 p-6">
      <section aria-labelledby="card-story-title">
        <h2 id="card-story-title" className="text-title-md text-foreground">
          Spend Guardrails
        </h2>
        <p className="text-caption text-muted-foreground mt-1">
          Screen readers list this card among the page&rsquo;s regions.
        </p>
      </section>
    </Card>
  ),
};

/** Content runs to the edge and is clipped by the rounded corners. */
export const ClipsContent: Story = {
  render: (args) => (
    <Card {...args} className="w-139">
      <div className="bg-muted text-foreground px-6 py-4 text-sm">A full-width row at the top</div>
      <div className="text-muted-foreground px-6 py-10 text-sm">Body</div>
      <div className="bg-muted text-foreground px-6 py-4 text-sm">
        A full-width row at the bottom
      </div>
    </Card>
  ),
};
