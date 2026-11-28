import type { Meta, StoryObj } from "@storybook/nextjs-vite";

/**
 * Every color token, grouped as in tokens.css. This is the code twin of the
 * Figma variables panel: each swatch names its Tailwind utility and the
 * Figma variable it mirrors.
 *
 * Class names are written out in full so Tailwind can find them when it
 * scans the source; it cannot see names that are assembled at runtime.
 */
type Swatch = { utility: string; figma: string; note?: string };

const groups: { title: string; swatches: Swatch[] }[] = [
  {
    title: "Surfaces, darkest to lightest",
    swatches: [
      { utility: "bg-background", figma: "base/background", note: "Page" },
      { utility: "bg-surface-sunken", figma: "surface/sunken", note: "Wells" },
      { utility: "bg-card", figma: "base/card", note: "Cards, side panel" },
      { utility: "bg-popover", figma: "base/popover", note: "Menus, dialogs" },
      { utility: "bg-secondary", figma: "base/secondary", note: "Toast" },
      { utility: "bg-accent", figma: "base/accent", note: "Selected" },
    ],
  },
  {
    title: "Text",
    swatches: [
      { utility: "bg-foreground", figma: "base/foreground" },
      { utility: "bg-muted-foreground", figma: "base/muted-foreground" },
    ],
  },
  {
    title: "Lines",
    swatches: [
      { utility: "bg-border", figma: "base/border", note: "Raised surfaces" },
      { utility: "bg-border-subtle", figma: "border/subtle", note: "Dividers" },
      { utility: "bg-input", figma: "base/input", note: "Inputs" },
      { utility: "bg-ring", figma: "base/ring", note: "Focus ring" },
    ],
  },
  {
    title: "Brand and actions",
    swatches: [
      { utility: "bg-primary", figma: "base/primary" },
      { utility: "bg-primary-subtle", figma: "brand/primary-subtle" },
      { utility: "bg-primary-border", figma: "brand/primary-border" },
      { utility: "bg-brand-gradient-start", figma: "brand/gradient-start" },
      { utility: "bg-brand-gradient-end", figma: "brand/gradient-end" },
      { utility: "bg-brand-ember", figma: "brand/ember", note: "Logo mark" },
      { utility: "bg-destructive", figma: "base/destructive" },
    ],
  },
  {
    title: "Data marks",
    swatches: [
      { utility: "bg-data-primary", figma: "data/primary" },
      { utility: "bg-data-secondary", figma: "data/secondary" },
      { utility: "bg-data-muted", figma: "data/muted" },
      { utility: "bg-data-track", figma: "data/track" },
    ],
  },
  {
    title: "Money",
    swatches: [
      { utility: "bg-money-wasted", figma: "money/wasted", note: "Only for waste" },
      { utility: "bg-money-wasted-subtle", figma: "money/wasted-subtle" },
      { utility: "bg-money-wasted-border", figma: "money/wasted-border" },
      { utility: "bg-money-saved", figma: "money/saved" },
      { utility: "bg-money-saved-subtle", figma: "money/saved-subtle" },
      { utility: "bg-money-saved-border", figma: "money/saved-border" },
    ],
  },
  {
    title: "Status",
    swatches: [
      { utility: "bg-status-success", figma: "status/success", note: "Done, kept" },
      { utility: "bg-status-success-subtle", figma: "status/success-subtle" },
      { utility: "bg-status-success-border", figma: "status/success-border" },
      { utility: "bg-status-warning", figma: "status/warning", note: "The one caution" },
      { utility: "bg-status-warning-subtle", figma: "status/warning-subtle" },
      { utility: "bg-status-warning-border", figma: "status/warning-border" },
      { utility: "bg-status-danger", figma: "status/danger", note: "Failure only" },
      { utility: "bg-status-danger-subtle", figma: "status/danger-subtle" },
      { utility: "bg-status-danger-border", figma: "status/danger-border" },
    ],
  },
  {
    title: "Sidebar",
    swatches: [
      { utility: "bg-sidebar", figma: "base/sidebar-background" },
      { utility: "bg-sidebar-foreground", figma: "base/sidebar-foreground" },
      { utility: "bg-sidebar-accent", figma: "base/sidebar-accent" },
      { utility: "bg-sidebar-border", figma: "base/sidebar-border" },
    ],
  },
];

function ColorTokens() {
  return (
    <div className="flex w-[880px] flex-col gap-10 p-8">
      {groups.map((group) => (
        <section key={group.title} aria-label={group.title}>
          <h2 className="text-label-caps text-muted-foreground">{group.title}</h2>
          <ul className="mt-4 grid grid-cols-3 gap-x-6 gap-y-4">
            {group.swatches.map((swatch) => (
              <li key={swatch.utility} className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className={`border-border size-11 shrink-0 rounded-lg border ${swatch.utility}`}
                />
                <span className="flex min-w-0 flex-col">
                  <span className="text-mono-sm truncate">{swatch.utility}</span>
                  <span className="text-caption text-muted-foreground truncate">
                    {swatch.figma}
                    {swatch.note ? ` · ${swatch.note}` : ""}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

const meta = {
  title: "Foundations/Colors",
  component: ColorTokens,
} satisfies Meta<typeof ColorTokens>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllColors: Story = {};
