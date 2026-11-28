import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { TruncatedText, type TruncatedTextProps } from "./truncated-text";

/**
 * A helper used by the list rows, not a Figma component: the rule from
 * board 06.2 that any cut-off text shows its full text in the kit Tooltip.
 */
const meta = {
  title: "Guardian/Truncated Text",
  component: TruncatedText,
  args: { text: "training-cluster-2" },
  decorators: [
    (Story) => (
      <div className="bg-card text-foreground w-50 rounded-xl p-6 text-sm">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<TruncatedTextProps>;

export default meta;

type Story = StoryObj<TruncatedTextProps>;

/** Change the text in the Controls panel below. */
export const Playground: Story = {};

/** Text that fits is plain text: no tooltip, not a Tab stop. */
export const Fits: Story = {};

const LONG_NAME = "llm-research-finetune-llama-70b-instruct-europe-west-4";

/** Text that does not fit ends with "…". Hover it, or reach it with Tab, to read all of it. */
export const CutOff: Story = {
  args: { text: LONG_NAME },
};

/** On a link: the link itself is cut off and shows the tooltip, with no second Tab stop. */
export const OnALink: Story = {
  render: () => (
    <TruncatedText text={LONG_NAME} asChild>
      <a href="#cluster" className="text-link underline-offset-4 hover:underline">
        {LONG_NAME}
      </a>
    </TruncatedText>
  ),
};
