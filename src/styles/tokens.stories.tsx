import type { Meta, StoryObj } from "@storybook/nextjs-vite";

/**
 * A reference page for the design tokens, the code twin of the Figma
 * variables panel. Phase 1 extends it as the full token set is added.
 */
const colorTokens = [
  { name: "background", className: "bg-background", figma: "base/background" },
  { name: "card", className: "bg-card", figma: "base/card" },
  { name: "border", className: "bg-border", figma: "base/border" },
  { name: "muted-foreground", className: "bg-muted-foreground", figma: "base/muted-foreground" },
  { name: "foreground", className: "bg-foreground", figma: "base/foreground" },
] as const;

function ColorTokens() {
  return (
    <ul className="grid w-[640px] grid-cols-1 gap-3">
      {colorTokens.map((token) => (
        <li key={token.name} className="flex items-center gap-4">
          <span
            aria-hidden="true"
            className={`border-border size-12 shrink-0 rounded-xl border ${token.className}`}
          />
          <span className="flex flex-col">
            <span className="font-mono text-sm">{token.name}</span>
            <span className="text-muted-foreground text-xs">Figma: {token.figma}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

const meta = {
  title: "Foundations/Color tokens",
  component: ColorTokens,
} satisfies Meta<typeof ColorTokens>;

export default meta;

type Story = StoryObj<typeof meta>;

export const All: Story = {};
