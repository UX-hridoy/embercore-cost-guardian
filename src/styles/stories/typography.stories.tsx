import type { Meta, StoryObj } from "@storybook/nextjs-vite";

/**
 * Every text style in use, each shown with the utility that applies it and
 * the Figma style it mirrors.
 */
const styles = [
  { utility: "text-figure-lg", figma: "custom/figure-lg · 26/30", sample: "$8,240.00" },
  { utility: "text-title-lg", figma: "custom/title-lg · 22/28", sample: "3 H100s look idle" },
  { utility: "text-title-md", figma: "custom/title-md · 18/24", sample: "Idle Watchdog" },
  {
    utility: "text-base",
    figma: "text-base/leading-normal/normal · 16/24",
    sample: "Base text",
  },
  {
    utility: "text-sm",
    figma: "text-sm/leading-normal/normal · 14/20",
    sample: "training-cluster-2 finished its job on Sunday.",
  },
  {
    utility: "text-sm font-medium",
    figma: "text-sm/leading-normal/medium · 14/20",
    sample: "Snapshot & stop",
  },
  {
    utility: "text-caption",
    figma: "custom/caption · 13/18",
    sample: "Wasted right now · 3 idle GPUs",
  },
  {
    utility: "text-xs",
    figma: "text-xs/leading-normal/normal · 12/16",
    sample: "Idle since Sunday",
  },
  { utility: "text-mono-sm", figma: "custom/mono-sm · 13/20", sample: "$15.92/hr" },
  { utility: "text-metric-sm", figma: "custom/metric-sm · 12/16", sample: "+$8.97/hr" },
  { utility: "text-label-caps", figma: "custom/label-caps · 11/16", sample: "Wasted so far" },
  { utility: "text-axis", figma: "custom/axis · 10/14", sample: "SAT 08:00" },
  { utility: "text-metric-xl", figma: "custom/metric-xl · 32/36", sample: "1,240" },
  { utility: "text-metric-lg", figma: "custom/metric-lg · 24/28", sample: "1,240" },
  { utility: "text-metric-md", figma: "custom/metric-md · 16/20", sample: "1,240" },
  { utility: "text-metric-xs", figma: "custom/metric-xs · 10/12", sample: "1,240" },
] as const;

function TextStyles() {
  return (
    <ul className="flex w-[880px] flex-col p-8">
      {styles.map((style) => (
        <li
          key={style.utility}
          className="border-border-subtle grid grid-cols-[1fr_300px] items-baseline gap-6 border-b py-4"
        >
          <span className={style.utility}>{style.sample}</span>
          <span className="flex flex-col">
            <span className="text-mono-sm">{style.utility}</span>
            <span className="text-caption text-muted-foreground">{style.figma}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

const meta = {
  title: "Foundations/Typography",
  component: TextStyles,
} satisfies Meta<typeof TextStyles>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllTextStyles: Story = {};
