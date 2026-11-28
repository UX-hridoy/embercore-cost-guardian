import type { Meta, StoryObj } from "@storybook/nextjs-vite";

/** Corner radius and shadow tokens. */
const radii = [
  { utility: "rounded-xs", px: 2 },
  { utility: "rounded-sm", px: 6 },
  { utility: "rounded-md", px: 8 },
  { utility: "rounded-lg", px: 10 },
  { utility: "rounded-xl", px: 16 },
  { utility: "rounded-2xl", px: 20 },
  { utility: "rounded-3xl", px: 24 },
  { utility: "rounded-full", px: 9999 },
] as const;

const shadows = [
  { utility: "shadow-sm", figma: "shadow/sm" },
  { utility: "shadow-md", figma: "shadow/md · menus, tooltips" },
  { utility: "shadow-lg", figma: "shadow/lg" },
  { utility: "shadow-card", figma: "elevation/card · cards" },
  { utility: "shadow-overlay", figma: "elevation/overlay · side panel, dialogs, toast" },
  { utility: "shadow-glow-primary", figma: "glow/primary · primary button" },
] as const;

function ShapeTokens() {
  return (
    <div className="flex w-[880px] flex-col gap-12 p-8">
      <section aria-label="Corner radius">
        <h2 className="text-label-caps text-muted-foreground">Corner radius</h2>
        <ul className="mt-4 grid grid-cols-4 gap-6">
          {radii.map((radius) => (
            <li key={radius.utility} className="flex flex-col gap-2">
              <span
                aria-hidden="true"
                className={`border-border bg-card h-16 border ${radius.utility}`}
              />
              <span className="text-mono-sm">{radius.utility}</span>
              <span className="text-caption text-muted-foreground">
                {radius.px === 9999 ? "pill" : `${radius.px}px`}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Shadows">
        <h2 className="text-label-caps text-muted-foreground">Shadows</h2>
        <ul className="mt-6 grid grid-cols-3 gap-x-8 gap-y-10">
          {shadows.map((shadow) => (
            <li key={shadow.utility} className="flex flex-col gap-3">
              <span
                aria-hidden="true"
                className={`border-border bg-card h-20 rounded-xl border ${shadow.utility}`}
              />
              <span className="flex flex-col">
                <span className="text-mono-sm">{shadow.utility}</span>
                <span className="text-caption text-muted-foreground">{shadow.figma}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

const meta = {
  title: "Foundations/Shape",
  component: ShapeTokens,
} satisfies Meta<typeof ShapeTokens>;

export default meta;

type Story = StoryObj<typeof meta>;

export const RadiusAndShadows: Story = {};
